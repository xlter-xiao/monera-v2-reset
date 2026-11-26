# MONERA — Local-First Sync, Data Model & Financial Ledger (`SPEC-004` & `SPEC-005`)

**Cakupan:** `SPEC-004` (Local-First Storage & Offline Sync Protocol) dan `SPEC-005` (Model Data, Ledger Keuangan & Aturan 6 Jenis Aset)  
**Tanggal Penyusunan:** 2026-11-26  
**Keputusan Terkait:** `DEC-011`, `DEC-013`, `DEC-019`, `DEC-020`, `DEC-023`, `DEC-025`

---

## BAGIAN A — `SPEC-004`: `DatabasePort`, Local-First Storage & Sync Protocol

### 1. Kontrak `DatabasePort` Lintas Platform (`DEC-023`)

Domain tidak boleh mengetahui apakah data berasal dari **SQLite lokal (Mobile)** atau **Supabase PostgreSQL (Web)**. Seluruh repository diimplementasikan melalui interface TypeScript di `src/core/ports/database.port.ts`:

```typescript
export interface DatabasePort {
  runInTransaction<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T>;
  assets: AssetRepository; // Mencakup 6 jenis aset tetap (termasuk WALLET & CREDIT_PAYLATER)
  categories: CategoryRepository;
  transactions: TransactionRepository;
  budgets: BudgetRepository;
  savingJars: SavingJarRepository;
  debtsCredits: DebtCreditRepository;
  paymentSchedules: PaymentScheduleRepository;
  gamification: GamificationRepository;
  syncState?: SyncStateRepository; // Opsional/no-op pada Web cloud-first adapter
  outbox?: SyncOutboxRepository;   // Opsional/no-op pada Web cloud-first adapter
}
```

- **Adapter Mobile (`src/infrastructure/db/sqlite/`):** Memakai `expo-sqlite` (`openDatabaseSync('monera.db')` + mode WAL untuk performa concurrency baca/tulis) dan **Drizzle ORM** (`drizzle-orm/expo-sqlite`). Setiap mutasi yang disinkronkan membungkus **tulis tabel domain + tulis `sync_outbox`** dalam satu transaksi SQLite ACID.
- **Adapter Web (`src/infrastructure/db/supabase/`):** Langsung membaca/menulis ke tabel PostgreSQL via Supabase client dengan RLS aktif; `outbox` bersifat no-op karena Web membutuhkan sesi online.

### 2. Manajemen Migrasi Skema SQLite Offline
- Skema dikelola dengan `drizzle-kit` (*versioned SQL migration files* yang dibundel ke aplikasi).
- Saat startup Mobile, sebelum layar utama dibuka, `MigrationRunner` menjalankan migrasi tertunda secara transaksional.
- **Aturan Anti-Rusak Data Offline:**
  1. Dilarang menghapus kolom atau tabel berisi data pengguna dalam 1 rilis; gunakan pola *additive column* + backfill default.
  2. Sebelum migrasi besar, catat versi skema di tabel internal Drizzle dan uji jalur upgrade N-2 → N di unit test CI.

### 3. Protokol Sinkronisasi Offline & Resolusi Konflik (`DEC-019`, `DEC-025`)

#### A. Alur Push (`sync_outbox` → Supabase RPC)
1. Setiap aksi pengguna di Mobile menghasilkan ID **UUIDv4/UUIDv7** (via `expo-crypto`) dan `idempotency_key` unik (`UUID`) sekali saat tombol simpan ditekan (mencegah *double-tap* maupun *retry* ganda).
2. Jika pengguna belum login (`owner_scope_id = 'local'`), mutasi tetap masuk ke `sync_outbox` dengan `status = 'LOCAL_ONLY'` atau ditandai siap di-claim saat user menghubungkan akun cloud.
3. Ketika online dan terautentikasi:
   - Worker mengambil batch `sync_outbox` (`status IN ('PENDING', 'FAILED_RETRYABLE')`, urut `created_at ASC`, maks 50 item/batch).
   - Mengirim ke PostgreSQL RPC `sync_push_mutations(mutations jsonb)`.
   - PostgreSQL memeriksa constraint `UNIQUE(user_id, idempotency_key)`:
     - Jika kunci baru → proses mutasi, tetapkan `server_updated_at = now()`, kembalikan `APPLIED`.
     - Jika kunci sudah ada → jangan insert ulang, kembalikan `ALREADY_APPLIED` (*idempotent success*).
   - Klien menandai item `sync_outbox` sebagai `SYNCED` (atau menghapusnya secara aman setelah terkonfirmasi).
4. **Retry & Dead-Letter:** Gagal jaringan memakai *exponential backoff* (`5s`, `15s`, `60s`, `5m`, maks 5 percobaan per sesi), sedangkan error validasi permanen ditandai `DEAD_LETTER` untuk inspeksi/log lokal ter-redaksi tanpa memblokir antrean item lain.

#### B. Alur Pull & Kontrak RPC Sinkronisasi (`AUD-03`)
- Klien menyimpan `last_server_cursor` (`server_updated_at` / monotonic sequence terakhir yang diterima dari server, **bukan** jam perangkat klien) di tabel lokal `sync_state`.
- **Kontrak RPC `sync_push_mutations(mutations jsonb)`:**
  - Request item: `{ idempotency_key: string, entity_table: string, entity_id: string, operation: 'UPSERT' | 'INSERT_LEDGER', client_base_version: number, payload: Record<string, unknown> }`
  - Response item: `{ idempotency_key: string, status: 'APPLIED' | 'ALREADY_APPLIED' | 'CONFLICT_SERVER_WON' | 'REJECTED', server_version: number, server_updated_at: string, error_code?: string }`
- **Kontrak RPC `sync_pull_delta(since_cursor timestamptz)`:**
  - Response: `{ next_cursor: string, changes: Array<{ entity_table: string, entity_id: string, server_version: number, server_updated_at: string, deleted_at: string | null, row: Record<string, unknown> }> }`
- Klien menerapkan perubahan `changes` dan memperbarui `sync_state.last_server_cursor = next_cursor` dalam satu transaksi SQLite lokal.

#### C. Kebijakan Resolusi Konflik Eksplisit (`DEC-025`)

| Kelas Entitas | Strategi Konflik | Aturan Teknis |
| :--- | :--- | :--- |
| **Transaksi Keuangan (`transactions`)** | **Immutable Append-Only** (Nol LWW) | Transaksi tidak pernah ditimpa atau dihapus keras. Koreksi wajib membuat **reversal transaction** baru yang mereferensi `reverses_tx_id`. |
| **Master & Konfigurasi** (`assets`, `categories`, `budgets`, `saving_jars`, `debts_credits`, `payment_schedules`) | **Last-Write-Wins (LWW) berbasis Server Timestamp** | Server membandingkan `client_base_version` terhadap `sync_version` di PostgreSQL. Perubahan terbaru berdasarkan urutan penerimaan server (`server_updated_at`) menang untuk field metadata/limit, dan konflik dicatat sebagai metadata diagnostik non-PII. |
| **Saldo Aset (`assets.cached_balance_minor`)** | **Derived / Reconciled** | Saldo akhir aset selalu dapat direkonsiliasi dari `initial_balance_minor + delta_ledger(asset_id)` sesuai aturan tanda pada `SPEC-005` §2.1, sehingga tidak pernah hilang akibat dua perangkat mencatat pengeluaran offline secara bersamaan. |

---

## BAGIAN B — `SPEC-005`: Model Data & Financial Ledger

### 1. Standar Representasi Moneter & Parser Lokal Indonesia (`DEC-013`)

1. **Tipe Nilai Uang:** Seluruh nilai moneter disimpan sebagai **64-bit signed integer** dalam **minor unit** (`INTEGER` di SQLite, `BIGINT` di PostgreSQL). Untuk `IDR` (0 desimal efektif pada transaksi ritel atau skala `100` jika distandardisasi ke sen):
   - **Standar Resmi MONERA:** Simpan dalam **unit terkecil mata uang sesuai `minor_unit_exponent`** (`IDR` memakai `exponent = 0` sehingga `Rp50.000` = `50000`, atau `USD` memakai `exponent = 2` sehingga `$12.50` = `1250`). Setiap tabel moneter wajib menyertakan kolom `currency_code CHAR(3) DEFAULT 'IDR'` agar siap ekspansi *multi-currency* (`DEC-013`) tanpa *floating-point error*.
2. **Parser Input Angka Lokal Indonesia (`src/core/money/parseIdrInput.ts`):**
   - Menangani pemisah ribuan titik (`.`) dan pemisah desimal koma (`,`) secara deterministik:
     - `"50.000"` → `50000` (bukan `50` seperti bug `Number("50.000")` pada kode prototipe lama).
     - `"1.250.000"` → `1250000`.
     - Input kosong, negatif pada field positif, `NaN`, atau melebihi batas aman `Number.MAX_SAFE_INTEGER` langsung ditolak dengan `ValidationError`.

### 2. Skema Relasional Inti (SQLite Lokal & PostgreSQL Cloud)

Seluruh entitas utama berbagi kolom kepemilikan dan sinkronisasi standar:
- `id TEXT/UUID PRIMARY KEY`
- `owner_scope_id TEXT NOT NULL` (di Mobile: `'local'` atau `auth.uid()`; di PostgreSQL: `user_id UUID NOT NULL REFERENCES auth.users(id)`)
- `sync_version INTEGER NOT NULL DEFAULT 1`
- `created_at TEXT/TIMESTAMPTZ NOT NULL`
- `updated_at TEXT/TIMESTAMPTZ NOT NULL`
- `server_updated_at TEXT/TIMESTAMPTZ` (diisi oleh server saat sync)
- `deleted_at TEXT/TIMESTAMPTZ` (*soft delete* hanya untuk master data; **bukan** untuk transaksi ledger)

#### Tabel-Tabel Inti

| Tabel | Kolom Kunci & Relasi | Fungsi Domain |
| :--- | :--- | :--- |
| **`assets`** *(mencakup Dompet & 6 Tipe Aset)* | `id`, `owner_scope_id`, `asset_type` (`ENUM` tepat 6 nilai), `name`, `currency_code`, `initial_balance_minor`, `cached_balance_minor`, `credit_limit_minor`, `billing_day`, `due_day`, `target_amount_minor`, `target_date`, `is_archived` | Menyimpan seluruh akun finansial milik pengguna dalam kerangka tepat 6 jenis aset tetap (`DEC-011`). |
| **`categories`** | `id`, `owner_scope_id`, `name`, `kind` (`INCOME` \| `EXPENSE`), `icon_key`, `color_token`, `is_system`, `sort_order` | Kategori transaksi bawaan & kustom pengguna (terpisah dari 6 jenis aset). |
| **`transactions`** *(Immutable Ledger)* | `id`, `owner_scope_id`, `idempotency_key` (`UNIQUE`), `tx_kind` (`INCOME` \| `EXPENSE` \| `TRANSFER` \| `REVERSAL` \| `ADJUSTMENT`), `adjustment_direction` (`INCREASE` \| `DECREASE`, wajib untuk `ADJUSTMENT`), `amount_minor` (`> 0`), `currency_code`, `asset_id` (`FK -> assets`), `counterparty_asset_id` (nullable, wajib untuk `TRANSFER`), `category_id` (`FK -> categories`), `note`, `occurred_at`, `reverses_tx_id` (`FK -> transactions`, wajib untuk `REVERSAL`), `status` (`POSTED` \| `REVERSED`) | Buku besar permanen. Saat dibatalkan, baris asli ditandai `status = 'REVERSED'` dan dibuat baris baru `tx_kind = 'REVERSAL'` dengan `reverses_tx_id = original.id`. |
| **`budgets`** | `id`, `owner_scope_id`, `category_id` (`FK`), `period_month` (`YYYY-MM`), `limit_minor`, `currency_code`, `rollover_enabled` | Alokasi batas pengeluaran per kategori per bulan. Realisasi dihitung dari agregasi `transactions` (`POSTED` dikurangi efek `REVERSAL`). |
| **`saving_jars`** | `id`, `owner_scope_id`, `linked_asset_id` (`FK -> assets` tipe `SAVING_JAR`), `title`, `target_minor`, `current_minor`, `deadline_at`, `status` (`ACTIVE` \| `COMPLETED` \| `PAUSED`) | Target tabungan dengan progres dana terpisah dari dompet belanja harian. |
| **`debts_credits`** | `id`, `owner_scope_id`, `linked_asset_id` (`FK -> assets` tipe `DEBT_CREDIT`), `direction` (`PAYABLE_UTANG` \| `RECEIVABLE_PIUTANG`), `person_name`, `principal_minor`, `remaining_minor`, `due_at`, `status` (`OPEN` \| `PARTIAL` \| `SETTLED`) | Pencatatan utang dan piutang beserta histori pembayaran cicilan yang tertaut ke `transactions`. |
| **`payment_schedules`** | `id`, `owner_scope_id`, `title`, `asset_id` (`FK`), `category_id` (`FK`), `amount_minor`, `frequency` (`ONCE` \| `WEEKLY` \| `MONTHLY` \| `YEARLY`), `next_due_at`, `auto_remind`, `is_active` | Jadwal tagihan rutin (listrik, kos, cicilan PayLater) & pengingat jatuh tempo. |
| **`gamification_state`** | `id`, `owner_scope_id`, `xp_total`, `level`, `current_streak_days`, `last_log_date`, `unlocked_badges_json` | Status progres gamifikasi Mone yang sinkron lintas perangkat. |
| **`sync_state`** *(Mobile Only)* | `owner_scope_id` (`PRIMARY KEY`), `last_server_cursor` (`TEXT`), `last_synced_at` (`TEXT`) | Menyimpan cursor sinkronisasi terakhir berbasis *server timestamp* PostgreSQL. |
| **`sync_outbox`** *(Mobile Only)* | `id`, `owner_scope_id`, `entity_table`, `entity_id`, `operation`, `client_base_version`, `payload_json`, `idempotency_key` (`UNIQUE`), `retry_count`, `status`, `last_error_code`, `created_at` | Antrean mutasi offline di SQLite Mobile. |

#### 2.1 Aturan Tanda & Kalkulasi Saldo Aset (`AUD-02`)
Untuk setiap aset `A`, efek mutasi dari baris `transactions` (`tx`) terhadap `A.cached_balance_minor` adalah deterministik:
- `INCOME` (`tx.asset_id = A.id`): **`+ amount_minor`**
- `EXPENSE` (`tx.asset_id = A.id`): **`- amount_minor`**
- `TRANSFER`:
  - Jika `tx.asset_id = A.id` (sumber): **`- amount_minor`**
  - Jika `tx.counterparty_asset_id = A.id` (tujuan): **`+ amount_minor`**
- `ADJUSTMENT` (`tx.asset_id = A.id`): **`+ amount_minor`** jika `adjustment_direction = 'INCREASE'`, atau **`- amount_minor`** jika `adjustment_direction = 'DECREASE'`.
- `REVERSAL` (`reverses_tx_id = orig.id`): Membalik persis efek tanda dari transaksi `orig` (sehingga `orig + reversal = 0` bersih pada saldo maupun agregasi laporan).
- *Catatan `CREDIT_PAYLATER`:* Pengeluaran mencatat saldo pemakaian/utang kartu (`- amount_minor` terhadap sisa limit), sedangkan `TRANSFER` pembayaran dari `WALLET` ke `CREDIT_PAYLATER` memulihkan saldo/limit kartu (`+ amount_minor`).

### 3. Aturan Bisnis Keras untuk 6 Jenis Aset Tetap (`DEC-011`)

Tipe aset dikunci di level TypeScript Enum, SQLite `CHECK` constraint, dan PostgreSQL `ENUM/CHECK` (`CREATE TYPE asset_type_enum`):
**Dilarang keras** menyediakan UI atau endpoint untuk membuat jenis aset ketujuh.

| # | Kode Resmi (`asset_type`) | Label UI (ID) | Aturan Bisnis & Ruang Lingkup MVP |
| :---: | :--- | :--- | :--- |
| 1 | `WALLET` | **Dompet** | Tunai, rekening bank, e-wallet (GoPay/OVO/DANA/ShopeePay). Mendukung pemasukan, pengeluaran, transfer antar-aset, tidak boleh minus kecuali pengguna mengonfirmasi penyesuaian saldo. |
| 2 | `BUSINESS_POS` | **Bisnis & POS** | **Fase Bertahap (`DEC-011`):** Di MVP dapat dibuat sebagai wadah saldo kas usaha terpisah di Asset Studio serta menerima transaksi dasar; fitur kasir/POS penuh, stok barang, dan laporan laba-rugi usaha dibangun pasca-MVP tanpa mengubah skema inti. |
| 3 | `CREDIT_PAYLATER` | **Kartu Kredit & PayLater** | Memiliki `credit_limit_minor`, `billing_day`, dan `due_day`. Pengeluaran mengurangi sisa limit dan menambah tagihan terutang (*outstanding balance*); pembayaran tagihan dicatat sebagai `TRANSFER` dari `WALLET` ke `CREDIT_PAYLATER`. |
| 4 | `SAVING_JAR` | **Saving Jar** | Terhubung ke modul `Saving Jar`. Setoran dari `WALLET` dicatat sebagai `TRANSFER` agar total kekayaan bersih tetap akurat tanpa terhitung ganda sebagai pengeluaran. |
| 5 | `DEBT_CREDIT` | **Utang Piutang** | Terhubung ke modul `Debt & Credit`. Mencatat total kewajiban (`Utang`) dan hak tagih (`Piutang`); pelunasan membuat transaksi tertaut ke `WALLET` terkait. |
| 6 | `INVESTMENT` | **Aset Investasi** | **Fase Bertahap (`DEC-011`):** Di MVP berfungsi sebagai pencatat modal/nilai aset investasi (reksadana, emas, saham, deposito) secara manual agar masuk dalam perhitungan kekayaan bersih (*net worth*); integrasi harga pasar real-time & analitik portofolio lanjutan dibangun pasca-MVP. |

### 4. Acceptance Criteria `SPEC-004` & `SPEC-005`
- [ ] Unit test membuktikan `parseIdrInput("50.000") === 50000` dan `parseIdrInput("1.000.000") === 1000000`.
- [ ] Uji SQLite + PostgreSQL membuktikan mengirim mutasi dengan `idempotency_key` sama sebanyak 3 kali hanya menghasilkan **1 baris transaksi** dan **1 perubahan saldo**.
- [ ] Pembatalan transaksi tidak pernah menjalankan `DELETE FROM transactions`; selalu membuat record `REVERSAL` yang mengembalikan saldo secara tepat.
- [ ] Insert ke tabel `assets` dengan `asset_type` di luar 6 nilai resmi ditolak di lapisan validasi TS, SQLite `CHECK`, dan PostgreSQL `CHECK`.
