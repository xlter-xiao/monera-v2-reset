# MONERA — Project Owner Decision Review (Stage 4.2)

**Tahap:** Stage 4.2 — Project Owner Decision Review
**Tanggal Penyusunan:** 2026-11-25
**Tanggal Persetujuan Final:** 2026-11-26
**Status Dokumen:** **APPROVED BY PROJECT OWNER (`DEC-022`–`DEC-030`)**
**Dokumen Rujukan:** [TECHNICAL_DECISION_PROPOSALS.md](./TECHNICAL_DECISION_PROPOSALS.md), [DECISIONS.md](./DECISIONS.md), [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md), [TECHNICAL_STACK_VALIDATION.md](./TECHNICAL_STACK_VALIDATION.md)

---

## Petunjuk Penggunaan Dokumen Ini

Dokumen ini adalah **lembar pengambilan keputusan resmi** untuk seluruh 9 pertanyaan teknis terbuka (TQ-001 s.d. TQ-009) proyek MONERA.

**Cara pengisian:**
1. Baca setiap TQ secara lengkap — meliputi rekomendasi, alternatif, risiko, dan dampak jangka panjang.
2. Pilih satu dari empat opsi keputusan yang tersedia untuk setiap TQ:
   - ✅ **APPROVE RECOMMENDATION** — Rekomendasi utama diterima sebagaimana adanya.
   - ✏️ **APPROVE WITH MODIFICATION** — Rekomendasi diterima dengan perubahan spesifik yang tercatat.
   - ❌ **REJECT RECOMMENDATION** — Rekomendasi ditolak; pilih alternatif atau tentukan arah baru.
   - ⏸️ **DEFER DECISION** — Keputusan ditunda; catat kondisi dan tenggat waktu penundaan.
3. Isi kolom **Catatan & Instruksi Project Owner** dengan detail apapun yang relevan.

> [!IMPORTANT]
> Tidak ada keputusan dalam dokumen ini yang berlaku sebagai FINAL sebelum Project Owner mengisi dan menyahkan kolom keputusan secara eksplisit. Seluruh rekomendasi berstatus PROPOSED.

> [!CAUTION]
> Keputusan di sini akan menjadi landasan langsung penyusunan Master Blueprint (Stage 5). Perubahan setelah Master Blueprint disahkan akan membutuhkan proses revisi tersendiri.

---

## Ringkasan Keputusan (Dashboard)

| TQ | Topik | Rekomendasi Utama | Status Keputusan |
| :--- | :--- | :--- | :---: |
| TQ-001 | Target Expo SDK | Expo SDK 58 (clean bootstrap + `npx expo-doctor`) | ✏️ APPROVED WITH MODIFICATION (`DEC-022`) |
| TQ-002 | Local-First DB Engine | Mobile: `expo-sqlite` + Drizzle ORM; Web: Cloud-first (Supabase) via `DatabasePort` | ✏️ APPROVED WITH MODIFICATION (`DEC-023`) |
| TQ-003 | Enkripsi DB Lokal | Layered Security (`SecureStore` + OS Enc. + PIN/Biometric + `allowBackup="false"`) | ✏️ APPROVED WITH MODIFICATION (`DEC-024`) |
| TQ-004 | Strategi Sinkronisasi & Konflik | Append-Only Ledger + Outbox + Idempotency + LWW (Master Data) | ✅ APPROVED RECOMMENDATION (`DEC-025`) |
| TQ-005 | State Management & Data Fetching | TanStack Query + Zustand (SQLite = *source of truth* Mobile) | ✅ APPROVED RECOMMENDATION (`DEC-026`) |
| TQ-006 | Build & Hosting Web | EAS Build (Cloud) + Cloudflare Pages Free Tier (tanpa Workers) | ✅ APPROVED RECOMMENDATION (`DEC-027`) |
| TQ-007 | Monitoring & Observability | Esensial (Error Boundary, Logger, Play Vitals, Apple/Xcode) + Sentry pra-rilis (PII-scrubbed) | ✏️ APPROVED WITH MODIFICATION (`DEC-028`) |
| TQ-008 | Aset Visual 2.5D Mone & Ikon UI | WebP + `expo-image` + `lucide-react-native` + Lottie opsional selektif | ✏️ APPROVED WITH MODIFICATION (`DEC-029`) |
| TQ-009 | Initial Git Commit & Cleanup | Initial commit `docs/` di `main` → `archive/legacy-prototype` → verifikasi → cleanup terkendali | ✏️ APPROVED WITH MODIFICATION (`DEC-030`) |

---

## Konteks Teknis Sebelum Memulai

Sebelum menelaah setiap TQ, perhatikan fakta-fakta teknis terverifikasi dari workspace saat ini yang memengaruhi keputusan:

| Fakta | Nilai Aktual | Dampak pada Keputusan |
| :--- | :--- | :--- |
| Expo SDK terinstall | `expo@58.0.26` | TQ-001 |
| Expo Router terinstall | `expo-router@58.0.32` | TQ-001 |
| React / React Native | `19.3.0` / `0.88.1` | TQ-001 |
| Local DB saat ini | `AsyncStorage` v2.2.0 (plaintext, non-ACID) | TQ-002, TQ-003 |
| ID transaksi lama | `Date.now()` (tidak aman multi-device) | TQ-004 |
| State management lama | `AppContext.js` tunggal (global, tidak modular) | TQ-005 |
| Ruang disk C: | **1.99 GB free** (tidak cukup untuk Android Gradle) | TQ-006 |
| EAS CLI | Tidak terinstall di PATH | TQ-006 |
| adb | Tidak terdeteksi di PATH | TQ-006 |
| Crash monitoring | Tidak ada (zero observability) | TQ-007 |
| Aset Mone | `assets/` kosong — belum ada ilustrasi | TQ-008 |
| Git status | `main` branch, 0 commit, staging area bersih | TQ-009 |
| Backup eksternal | Terverifikasi SHA-256 — 53/53 file di `monera-backups/` | TQ-009 |
| `monera/` duplikat | Konfirmasi snapshot prototipe Expo 51 lama (tidak ada file unik) | TQ-009 |
| `.env` Supabase | Tersimpan lokal, kunci kosong, **tidak boleh masuk Git** | TQ-003, TQ-009 |

---

## TQ-001 — Target Expo SDK untuk Rebuild

### Latar Belakang

Prototipe lama menggunakan `expo@58.0.26` yang sudah terinstall, namun tercampur dengan sisa `@react-navigation/*` v6 (tidak diperlukan oleh `expo-router@58`), tidak memiliki TypeScript, dan belum ada `react-dom`, `react-native-web`, `expo-sqlite`, maupun `expo-secure-store`. Full rebuild membutuhkan baseline yang bersih dan terdefinisi.

### Rekomendasi Utama

**Expo SDK 58** — bootstrap bersih via `npx expo install` + verifikasi `npx expo-doctor` terhadap seluruh library inti (TypeScript, `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-crypto`, `react-dom`, `react-native-web`, `lucide-react-native`, `@supabase/supabase-js`).

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — SDK 58 (Rekomendasi)** | Bootstrap bersih pada versi yang sudah ada; hapus sisa deps lama; tambah deps resmi. | Jika semua library inti terkonfirmasi kompatibel via `expo-doctor`. |
| **B — Downgrade ke SDK 54/55** | Gunakan SDK generasi sebelumnya yang lebih teruji pada ekosistem library pihak ketiga. | Jika SDK 58 memiliki blocker kompatibilitas pada library krusial yang belum bisa diatasi. |
| **C — Bare React Native CLI** | *(Ditolak — bertentangan dengan DEC-018)* | Tidak tersedia. |

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — SDK 58** | Library pihak ketiga tertentu belum support React 19 / RN 0.88 secara penuh. | 🟡 Sedang |
| **B — SDK 54/55** | End-of-support lebih cepat; Google Play target SDK policy dapat memaksa upgrade lebih awal. | 🟠 Sedang-Tinggi |

### Dampak Jangka Panjang

- **SDK 58** memberikan umur dukungan lebih panjang sebelum perlu upgrade paksa, mendapat fitur Hermes Engine terbaru dan patch keamanan React Native New Architecture.
- **Downgrade ke SDK 54/55** berarti kemungkinan upgrade paksa dalam 12–18 bulan ke depan mengikuti kebijakan minimum target SDK Google Play.

### Konsekuensi Teknis Jika SDK 58 Dipilih

1. Semua library tambahan wajib dipasang via `npx expo install` (bukan `npm install`) agar versi dikelola Expo.
2. `@react-navigation/*` v6 wajib dihapus dari `package.json` (tidak dibutuhkan `expo-router@58`).
3. Perlu verifikasi eksplisit `react-dom` + `react-native-web` + `expo-router` untuk Web support.

---

### ✍️ Kolom Keputusan Project Owner — TQ-001

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (Expo SDK 58, clean bootstrap) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (SDK 58 dengan perubahan di bawah) | ✏️ **DIPILIH** |
| ❌ REJECT RECOMMENDATION (Pilih alternatif: SDK 54/55) | ⬜ |
| ⏸️ DEFER DECISION (Tunda; tetapkan kondisi/tenggat di bawah) | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-022`):**

```
APPROVED WITH MODIFICATION: Expo SDK 58, dengan validasi kompatibilitas wajib menggunakan
`npx expo-doctor` dan pemeriksaan dependency saat fase bootstrap. Jika ditemukan blocker
kompatibilitas, hentikan proses dan minta persetujuan Project Owner sebelum mengganti versi SDK.
```

---

---

## TQ-002 — Local-First Database Engine & Kompatibilitas Android, iOS, Web

### Latar Belakang

`AsyncStorage` yang digunakan prototipe lama menyimpan seluruh transaksi dalam JSON blob: tidak relasional, tidak ACID, tidak mendukung query agregasi (`SUM`, `GROUP BY`), dan data tersimpan sebagai plaintext. Ini **tidak layak** untuk ledger keuangan. MONERA membutuhkan engine lokal yang relasional, ACID, dan mampu query analitik keuangan offline (DEC-019).

### Rekomendasi Utama

**`expo-sqlite` + Drizzle ORM** di balik Repository Pattern (`DatabasePort`), dengan adapter Web menggunakan `expo-sqlite` WASM/OPFS atau IndexedDB fallback jika hosting tidak mendukung COOP/COEP.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — `expo-sqlite` + Drizzle ORM (Rekomendasi)** | First-party Expo, ACID penuh, SQL terindeks, migrasi terversi, tanpa biaya SaaS tambahan. | Default — cocok untuk semua prioritas platform MONERA. |
| **B — `expo-sqlite` tanpa ORM** | SQL runner langsung + typed query helpers ringan; kurang produktif tapi transparan. | Jika Drizzle ORM bermasalah di runtime target atau preferensi raw SQL lebih tinggi. |
| **C — WatermelonDB** | SQLite + JSI reactive; bagus untuk lazy-loading UI besar. | Jika observability reaktif per-row menjadi kebutuhan prioritas. |
| **D — PowerSync** | SQLite + sync engine terkelola khusus Supabase. | Jika tim ingin menghindari menulis sync protocol sendiri dan setuju dengan biaya layanan PowerSync saat skala. |
| **E — AsyncStorage / MMKV** | *(Tidak cocok — key-value, non-relasional, non-ACID)* | Tidak tersedia. |

### Perhatian Khusus: Kompatibilitas Web

`expo-sqlite` di Web menggunakan WASM + OPFS (Origin Private File System), yang membutuhkan header HTTP khusus:
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

Jika hosting Web (Cloudflare Pages / Vercel) tidak dikonfigurasi untuk menyertakan header ini, `expo-sqlite` WASM **tidak akan berjalan di Web**. Dalam kondisi ini, IndexedDB adapter di balik `DatabasePort` interface menjadi fallback yang aman, dengan konsekuensi Web tidak memiliki SQL penuh (hanya key-value store yang lebih terbatas).

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — expo-sqlite + Drizzle** | Migrasi skema SQLite di perangkat offline membutuhkan versioning ketat; WASM Web butuh konfigurasi header khusus. | 🟡 Sedang |
| **B — expo-sqlite tanpa ORM** | Produktivitas developer lebih rendah; query kompleks rawan bug tanpa type safety. | 🟡 Sedang |
| **C — WatermelonDB** | Setup JSI + Expo CNG lebih berat; dukungan Web kurang mulus dibanding expo-sqlite resmi. | 🟠 Sedang-Tinggi |
| **D — PowerSync** | Ketergantungan layanan eksternal berbayar; biaya muncul saat pengguna tumbuh. | 🟠 Sedang-Tinggi |

### Dampak Jangka Panjang

- **expo-sqlite + Drizzle** memberi kendali penuh atas skema dan migrasi; tidak ada biaya vendor sync; mudah diuji secara offline.
- **PowerSync** menghemat waktu pembuatan sync protocol manual tetapi menciptakan ketergantungan pada vendor dan membutuhkan anggaran operasional tambahan.
- Jika skema database lokal tidak didesain dengan versioning migrasi yang baik sejak awal, upgrade app di masa depan dapat merusak data pengguna yang jarang online.

---

### ✍️ Kolom Keputusan Project Owner — TQ-002

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (`expo-sqlite` + Drizzle ORM) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (tentukan modifikasi di bawah) | ✏️ **DIPILIH** |
| ❌ REJECT RECOMMENDATION (pilih alternatif: WatermelonDB / PowerSync / expo-sqlite tanpa ORM) | ⬜ |
| ⏸️ DEFER DECISION | ⬜ |

**Pertanyaan Tambahan untuk Project Owner:**

1. Apakah Web pendamping perlu mendukung penyimpanan data lokal secara penuh (SQLite WASM) atau cukup sebagai *read-only view* dari data cloud Supabase? *(Diputuskan: Web menggunakan pendekatan cloud-first melalui Supabase untuk MVP.)*
2. Apakah Drizzle ORM disetujui sebagai query layer, atau lebih memilih menulis SQL langsung untuk transparansi maksimal? *(Disetujui: Drizzle ORM untuk Mobile di balik `DatabasePort`.)*

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-023`):**

```
APPROVED WITH MODIFICATION: Mobile menggunakan `expo-sqlite` + Drizzle ORM dengan pendekatan
local-first. Web menggunakan pendekatan cloud-first melalui Supabase. `DatabasePort` wajib
memisahkan kontrak domain dari implementasi database masing-masing platform.
```

---

---

## TQ-003 — Kebutuhan Enkripsi Database Lokal

### Latar Belakang

DEC-021 menempatkan privasi data finansial sebagai prioritas utama. Prototipe lama menyimpan sesi auth dan data transaksi dalam `AsyncStorage` plaintext — ini langsung ditolak. Pertanyaannya bukan *apakah* perlu pengamanan, melainkan *seberapa dalam* enkripsi diterapkan: hanya credentials/token (via SecureStore + OS encryption), atau seluruh file database SQLite (SQLCipher).

### Rekomendasi Utama

**Layered Security — Opsi A:**
1. **`expo-secure-store`** (Android Keystore / iOS Keychain): wajib untuk token Supabase Auth, PIN hash+salt, dan metadata kunci.
2. **OS-level Encryption** (Android 10+ Full Disk Encryption / iOS Data Protection): melindungi seluruh file storage app termasuk SQLite database.
3. **PIN / Biometric App Lock** (`expo-local-authentication`): gate aplikasi — data tidak bisa diakses tanpa otentikasi aktif pengguna.
4. **`allowBackup` terkontrol**: menonaktifkan atau mengonfigurasi backup Android Auto Backup untuk mencegah file `.db` ter-backup tanpa kontrol ke Google Drive.
5. Arsitektur DB kompatibel dengan **SQLCipher** (Opsi B) di rilis keamanan mendatang tanpa membangun ulang.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — Layered Security (Rekomendasi)** | SecureStore + OS Encryption + PIN/Biometric + allowBackup terkontrol. Nol overhead performa DB. | Default — memenuhi DEC-021 tanpa risiko key-loss. |
| **B — SQLCipher Full DB Encryption** | Enkripsi file `.db` SQLite menggunakan kunci tersimpan di SecureStore. Perlindungan file `.db` di perangkat rooted. | Jika Project Owner menetapkan bahwa perangkat rooted adalah threat model yang harus ditangani sejak MVP. |
| **C — Plaintext tanpa SecureStore** | *(Ditolak — melanggar DEC-021)* | Tidak tersedia. |

### Perhatian Khusus: SQLCipher vs Layered Security

**Mengapa SQLCipher tidak direkomendasikan sebagai default MVP:**

1. **Risiko key-loss permanen:** Jika `expo-secure-store` kehilangan kunci (mis. saat restore backup OS, flash ROM, atau penggantian perangkat), seluruh database SQLite tidak dapat dibuka. Data keuangan pengguna hilang selamanya jika tidak ada backup cloud.
2. **Kompleksitas build native:** SQLCipher membutuhkan konfigurasi native build (EAS Dev Client / native module patching) yang menambah kompleksitas signifikan di fase bootstrap.
3. **Web tidak memiliki SQLCipher yang setara:** Pada Web, enkripsi database harus ditangani dengan pendekatan berbeda (session management, tidak ada persistent plaintext secret), sehingga SQLCipher tidak memberikan paritas lintas-platform.
4. **Overhead CPU:** Setiap query SQLite melewati lapisan enkripsi/dekripsi, yang dapat memengaruhi performa pada Android entry-level dengan banyak transaksi.

**Kapan SQLCipher layak diaktifkan:**
- Setelah strategi *key recovery* disepakati (mis. kunci di-wrap dengan cloud key management atau backup kunci terenkripsi di Supabase).
- Setelah uji kompatibilitas di Expo SDK 58 + EAS Dev Client terbukti stabil.
- Jika hasil user research menunjukkan bahwa pengguna target (mahasiswa, pekerja Indonesia) memiliki kebutuhan threat model setinggi itu.

### Perhatian Khusus: Web vs Mobile

`expo-secure-store` **tidak tersedia di Web browser**. Pada Web pendamping:
- Session token harus disimpan via cookie `httpOnly; Secure; SameSite=Strict` yang dikelola Supabase Auth.
- PIN tidak disimpan jangka panjang di `localStorage` atau `sessionStorage`.
- Strategi ini harus didokumentasikan eksplisit di SPEC-006 (Security Spec).

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — Layered Security** | Perangkat rooted tanpa enkripsi OS (Android versi sangat lama) dapat membaca file `.db`. Namun ini sudah di luar kontrol aplikasi. | 🟢 Rendah-Sedang |
| **B — SQLCipher** | Key-loss permanen saat penggantian perangkat / restore OS jika strategi key-recovery tidak disiapkan. | 🔴 Tinggi (tanpa mitigasi key-recovery) |

### Dampak Jangka Panjang

- **Opsi A** memberikan fondasi aman yang stabil untuk mayoritas pengguna Android Indonesia, sambil membuka jalan untuk mengaktifkan SQLCipher di rilis mendatang jika threat model membutuhkannya.
- **Opsi B sejak MVP** meningkatkan risiko kehilangan data pengguna jika strategi key-recovery belum matang, dan membutuhkan proses dukungan pelanggan yang kompleks saat terjadi key-loss.

---

### ✍️ Kolom Keputusan Project Owner — TQ-003

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (Layered Security: SecureStore + OS Enc. + PIN/Biometric) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (Layered Security + SQLCipher wajib sejak MVP dengan mitigasi key-recovery yang disepakati) | ✏️ **DIPILIH (Layered Security + `allowBackup="false"` + Cloud/CSV recovery)** |
| ❌ REJECT RECOMMENDATION (Pilih SQLCipher sejak MVP tanpa kondisi tambahan) | ⬜ |
| ⏸️ DEFER DECISION | ⬜ |

**Pertanyaan Tambahan untuk Project Owner:**

1. Apakah **perangkat rooted** dianggap sebagai threat model yang wajib ditangani sejak MVP? *(SQLCipher ditunda pasca-MVP; batas perlindungan didokumentasikan realistis.)*
2. Apakah **Android Auto Backup ke Google Drive** boleh diizinkan (dengan pengecualian file `.db` dan `.env`), atau seluruh backup otomatis harus dinonaktifkan? *(Diputuskan: `android:allowBackup="false"`, pemulihan via Cloud Sync atau ekspor CSV/JSON.)*

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-024`):**

```
APPROVED WITH MODIFICATION: Menggunakan Layered Security dengan SecureStore, enkripsi OS,
PIN/Biometric, konfigurasi `android:allowBackup="false"`, serta mekanisme pemulihan dan migrasi
data melalui Cloud Sync atau ekspor CSV/JSON. Batas perlindungan keamanan harus didokumentasikan
secara realistis.
```

---

---

## TQ-004 — Strategi Sinkronisasi & Resolusi Konflik

### Latar Belakang

DEC-019 mewajibkan: aplikasi berjalan penuh offline, sinkronisasi lintas perangkat saat login, penanganan konflik eksplisit, dan **nol duplikasi transaksi** akibat retry atau sync berulang. Prototipe lama menggunakan `Date.now()` sebagai ID transaksi — tidak aman untuk multi-device karena dua perangkat dapat menghasilkan ID yang sama pada detik yang sama.

### Rekomendasi Utama

**Outbox Queue + Immutable Append-Only Transaction Ledger + Idempotency Key + Server-Timestamp Delta Sync:**

1. **UUIDv4/UUIDv7** (via `expo-crypto`) sebagai ID semua entitas, dibuat di klien saat aksi pengguna.
2. **Transaksi keuangan:** *immutable append-only* — pembatalan menggunakan *reversal record*, bukan edit/delete.
3. **Idempotency Key:** setiap mutasi membawa `idempotency_key` unik; PostgreSQL memiliki constraint `UNIQUE(user_id, idempotency_key)` untuk mencegah duplikasi di server.
4. **Master & Konfigurasi** (Dompet, Kategori, Budget, Saving Jar, Jadwal): resolusi konflik **Last-Write-Wins (LWW)** berbasis `server_updated_at` (timestamp server PostgreSQL, bukan jam perangkat klien).
5. **Outbox Queue lokal:** Mutasi yang belum disinkronkan disimpan di tabel `sync_outbox` lokal SQLite sampai server mengonfirmasi penerimaan.
6. **Transisi Guest → Cloud:** Data lokal awal menggunakan `owner_scope_id = 'local'` yang diklaim saat akun terhubung.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — Outbox + Append-Only + Idempotency + LWW (Rekomendasi)** | Deterministik, nol duplikasi transaksi, payload delta hemat bandwidth. | Default. |
| **B — Prompt konflik manual** | Saat konflik terdeteksi di master data, pengguna diberi pilihan manual ("Gunakan data perangkat ini" vs "Gunakan data cloud"). | Jika rilis Android pertama hanya untuk 1 perangkat per pengguna dan kompleksitas sync ingin diminimalkan. |
| **C — CRDT Full State Merge** | Resolusi konflik otomatis berbasis Conflict-free Replicated Data Types. | Tidak direkomendasikan — kompleksitas tinggi, sulit diaudit untuk saldo keuangan. |
| **D — Full Overwrite (Client-Wins / Server-Wins)** | *(Ditolak — dapat menghapus transaksi offline)* | Tidak tersedia. |

### Perhatian Khusus: Keterbatasan Last-Write-Wins untuk Data Finansial

**LWW TIDAK digunakan untuk transaksi keuangan.** Risiko LWW pada transaksi:
- Perangkat A: edit nominal transaksi X dari Rp50.000 → Rp75.000 (offline).
- Perangkat B: edit transaksi X dari Rp50.000 → Rp60.000 (online).
- LWW akan memenangkan satu perubahan dan **membuang** yang lain tanpa jejak audit.

Itulah mengapa transaksi keuangan MONERA bersifat **immutable** — tidak ada edit nominal secara langsung. Jika perlu "koreksi", pengguna membuat transaksi reversal baru. Ini memastikan ledger keuangan selalu dapat diaudit secara penuh.

**LWW hanya berlaku untuk master data** (nama dompet, batas budget, nama kategori, dll.) di mana perubahan terakhir yang menang adalah trade-off yang dapat diterima karena tidak memengaruhi integritas saldo.

### Perhatian Khusus: Clock Klien vs Server Timestamp

Sync cursor harus selalu menggunakan **server timestamp / sequence dari PostgreSQL** — bukan jam perangkat klien. Jam perangkat dapat salah (manual set, timezone issue, drift), sehingga jika dijadikan basis LWW, konflik bisa diselesaikan dengan salah.

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — Outbox + Idempotency + LWW** | Desain skema `sync_outbox` dan PostgreSQL RPC yang salah dapat menyebabkan bottleneck atau deadlock saat banyak mutasi antri. | 🟡 Sedang |
| **B — Prompt konflik manual** | Pengguna multi-device dapat mengalami friction tinggi jika konflik sering muncul. | 🟡 Sedang |
| **C — CRDT** | Sangat kompleks untuk diaudit; implementasi yang salah dapat menghasilkan saldo yang tidak konsisten. | 🔴 Tinggi |

### Dampak Jangka Panjang

- **Outbox + Idempotency** memberikan fondasi yang benar untuk ekspansi ke multi-device, shared wallet, atau kolaborasi anggaran keluarga di masa depan, karena ledger sudah dirancang immutable dan idempoten sejak awal.
- **LWW tanpa batasan** (termasuk transaksi) akan menciptakan utang teknis yang sangat besar saat fitur sinkronisasi multi-device diperlukan.

---

### ✍️ Kolom Keputusan Project Owner — TQ-004

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (Outbox + Append-Only Ledger + Idempotency Key + LWW master data) | ✅ **DIPILIH** |
| ✏️ APPROVE WITH MODIFICATION (tentukan modifikasi di bawah) | ⬜ |
| ❌ REJECT RECOMMENDATION (Pilih alternatif: Prompt manual / pendekatan lain) | ⬜ |
| ⏸️ DEFER DECISION (rilis pertama Android hanya untuk 1 perangkat; defer sync spec) | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-025`):**

```
APPROVED RECOMMENDATION: Menggunakan append-only ledger, outbox queue, idempotency key,
immutable reversal record, serta LWW hanya untuk master data. Timestamp dan aturan sinkronisasi
harus mengikuti sumber server yang tepercaya.
```

---

---

## TQ-005 — State Management & Data Fetching Stack

### Latar Belakang

Prototipe lama menggunakan satu `AppContext.js` global yang menampung seluruh state transaksi, dompet, kategori, dan session auth dalam satu objek besar. Ini bertentangan langsung dengan prinsip Modular Monolith (DEC-018) dan menyebabkan re-render berlebih di seluruh aplikasi setiap kali satu bagian state berubah. MONERA membutuhkan solusi yang mendukung 10+ modul MVP yang independen.

### Rekomendasi Utama

**TanStack Query + Zustand**, masing-masing dengan peran terpisah:
- **TanStack Query**: mengelola async query ke SQLite (via Repository), caching per layar, loading/error states, dan invalidasi otomatis setelah mutasi.
- **Zustand**: mengelola ephemeral UI state dan app-level state (session, app-lock status, navigation state) per modul — bukan persistent financial data.

**Prinsip wajib:** Sumber kebenaran data keuangan tetap di SQLite lokal, bukan di store Zustand.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — TanStack Query + Zustand (Rekomendasi)** | Ringan, TypeScript-first, memisahkan DB state dari UI state, invalidasi mudah. | Default — cocok untuk Modular Monolith. |
| **B — Zustand saja + custom async hooks** | Kurangi jumlah library; tulis caching dan loading state secara manual per modul. | Jika ingin meminimalkan dependensi; membutuhkan lebih banyak boilerplate. |
| **C — Redux Toolkit + RTK Query** | Terstruktur untuk tim besar; boilerplate lebih banyak; kurang natural untuk SQLite lokal. | Tidak direkomendasikan untuk tahap awal MONERA. |
| **D — React Context per modul** | Nol library tambahan; mudah memicu re-render berlebih; tidak ada cache management. | Tidak direkomendasikan — tidak skalabel untuk 10+ modul. |

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — TanStack Query + Zustand** | Developer harus disiplin agar data keuangan tidak disimpan di Zustand persistent store. Butuh konvensi tim yang jelas. | 🟢 Rendah |
| **B — Zustand saja** | Tanpa cache layer, setiap navigasi layar memicu query ulang SQLite secara manual; risiko inconsistency tinggi. | 🟡 Sedang |
| **C — Redux Toolkit** | Boilerplate berlebihan memperlambat development fase awal; overhead tidak sebanding dengan kompleksitas MONERA MVP. | 🟡 Sedang |
| **D — React Context** | Re-render seluruh modul saat satu nilai berubah; kinerja degradasi parah pada device entry-level. | 🔴 Tinggi |

### Dampak Jangka Panjang

- **TanStack Query + Zustand** memudahkan penambahan modul baru (Bisnis & POS, Investasi) tanpa menyentuh state modul lain — sesuai prinsip Modular Monolith.
- Keduanya memiliki ekosistem aktif, adopsi komunitas React Native yang luas, dan lisensi MIT (gratis selamanya).
- Jika kemudian hari diputuskan beralih ke framework lain, `DatabasePort` interface memastikan layer query tidak terikat pada TanStack Query secara langsung.

---

### ✍️ Kolom Keputusan Project Owner — TQ-005

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (TanStack Query + Zustand) | ✅ **DIPILIH** |
| ✏️ APPROVE WITH MODIFICATION (tentukan modifikasi di bawah) | ⬜ |
| ❌ REJECT RECOMMENDATION (Pilih alternatif: Zustand saja / Redux Toolkit) | ⬜ |
| ⏸️ DEFER DECISION | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-026`):**

```
APPROVED RECOMMENDATION: Menggunakan TanStack Query dan Zustand dengan pembagian tanggung jawab
yang jelas. SQLite tetap menjadi source of truth untuk Mobile.
```

---

---

## TQ-006 — Strategi Build (EAS vs Local) & Hosting Web

### Latar Belakang

Ruang disk `C:` hanya tersisa **1.99 GB** — tidak mencukupi untuk Android SDK + Gradle + build tools yang membutuhkan 15–30 GB. EAS CLI belum terinstall. Mesin pengembangan adalah Windows, yang berarti build iOS secara lokal tidak mungkin dilakukan tanpa Mac. MONERA menargetkan Android → iOS → Web (DEC-017).

### Rekomendasi Utama

**EAS Build (Cloud)** untuk Android & iOS + **Cloudflare Pages atau Vercel** untuk Web pendamping.

### Alternatif Build Mobile

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A1 — EAS Build Cloud (Rekomendasi)** | Build Android & iOS di server Expo; tidak memakan disk lokal; signing dikelola aman di EAS Secrets. | Default — satu-satunya opsi yang bisa build iOS dari Windows. |
| **A2 — Local Android Gradle Build** | Build APK/AAB langsung di mesin lokal. Membutuhkan Android SDK + disk > 30 GB. | Hanya jika ruang disk diperluas > 30 GB dan iOS tidak diprioritaskan dari mesin yang sama. |

### Alternatif Hosting Web

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **B1 — Cloudflare Pages (Rekomendasi)** | CDN global dengan PoP Asia Tenggara kuat, gratis untuk static SPA, deploy dari Git. | Default — performa terbaik untuk pengguna Indonesia. |
| **B2 — Vercel** | CDN cepat, deploy dari Git, gratis untuk Hobby tier, ekosistem React-friendly. | Jika Project Owner lebih familiar dengan Vercel atau memiliki proyek lain di Vercel. |
| **B3 — EAS Hosting** | Hosting yang dikelola Expo. | Jika ingin konsistensi penuh dalam ekosistem Expo. |
| **B4 — VPS / Self-Hosted** | Server mandiri (mis. DigitalOcean, Hetzner). | Jika kontrol penuh atas server menjadi kebutuhan; overhead DevOps lebih tinggi. |

### Perhatian Khusus: Biaya EAS Build

EAS Build memiliki kuota build gratis bulanan yang terbatas pada tier Free. Untuk meminimalkan pemakaian kuota:
1. Gunakan satu **EAS Development Build** stabil selama fase coding JS/TS — tidak perlu memicu cloud build setiap perubahan.
2. Cloud build baru dipicu saat ada perubahan native module atau rilis publik.
3. Keystore Android & sertifikat iOS disimpan aman di EAS Secrets — **tidak pernah** di Git repository.

### Perhatian Khusus: Web COOP/COEP

Jika Web mendukung SQLite WASM (`expo-sqlite`), Cloudflare Pages atau Vercel perlu dikonfigurasi untuk menyertakan header:
```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```
Ini berdampak pada konten embed pihak ketiga (mis. widget iklan atau iframe) — perlu dipertimbangkan jika Web MONERA direncanakan mengandung konten embed.

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **EAS Build Cloud** | Kuota build gratis habis saat tim terlalu sering trigger cloud build. Mitigasi: gunakan Development Build stabil. | 🟡 Sedang |
| **Local Gradle** | Mustahil dengan 1.99 GB disk tersedia. | 🔴 Tidak Layak |
| **Cloudflare Pages** | Konfigurasi COOP/COEP perlu manual jika SQLite WASM digunakan di Web. | 🟢 Rendah |
| **Vercel** | Sama seperti Cloudflare Pages untuk COOP/COEP. Hobby tier memiliki batasan bandwidth. | 🟢 Rendah |

### Dampak Jangka Panjang

- **EAS Build** memudahkan proses continuous delivery — OTA update via `expo-updates` dapat mendorong perbaikan JS/TS tanpa review App Store baru untuk perubahan non-native.
- **Cloudflare Pages vs Vercel**: keduanya gratis dan memadai untuk MVP. Pilihan lebih ke preferensi dan familiarity Project Owner. Cloudflare Pages memiliki edge network lebih luas di Asia Tenggara.

---

### ✍️ Kolom Keputusan Project Owner — TQ-006

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (EAS Build Cloud + Cloudflare Pages atau Vercel) | ✅ **DIPILIH (Cloudflare Pages)** |
| ✏️ APPROVE WITH MODIFICATION (tentukan modifikasi di bawah — mis. pilih salah satu hosting) | ⬜ |
| ❌ REJECT RECOMMENDATION | ⬜ |
| ⏸️ DEFER DECISION | ⬜ |

**Sub-Keputusan Spesifik yang Diperlukan:**

| Sub-Keputusan | Pilihan | Tandai |
| :--- | :--- | :---: |
| Hosting Web Pendamping | **Cloudflare Pages** | ✅ **DIPILIH (Free Tier, tanpa Workers)** |
| Hosting Web Pendamping | **Vercel** | ⬜ |
| Hosting Web Pendamping | **EAS Hosting** | ⬜ |
| Hosting Web Pendamping | **Lainnya (tentukan di catatan)** | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-027`):**

```
APPROVED RECOMMENDATION: Menggunakan EAS Build Cloud dan Cloudflare Pages Free Tier untuk
hosting Web tanpa Cloudflare Workers pada kebutuhan awal.
```

---

---

## TQ-007 — Monitoring & Observability

### Latar Belakang

Prototipe lama tidak memiliki error monitoring sama sekali. MONERA akan menyimpan data keuangan sensitif pengguna — crash atau bug silent yang tidak terdeteksi (mis. kegagalan sync, error migrasi SQLite, atau corrupt outbox) dapat menyebabkan kehilangan data tanpa pengguna atau tim menyadarinya. Namun DEC-021 melarang pembeberan data finansial melalui log atau monitoring.

### Rekomendasi Utama

**Dua fase:**
1. **Fase Development / Internal Test:** React Error Boundaries + Structured Local Logger (semua log hanya di device, dengan redaction otomatis nilai finansial).
2. **Sebelum Rilis Publik Android:** Tambahkan **Sentry React Native** dengan konfigurasi ketat:
   - `beforeSend` hook memfilter semua event yang mengandung nominal, deskripsi transaksi, nama dompet, atau token.
   - Tanpa session replay (session replay dilarang karena bisa merekam layar saldo).
   - Sampling error terkontrol pada tier gratis Developer Sentry.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — Error Boundary + Logger + Sentry PII-Scrubbed (Rekomendasi)** | Stack trace akurat + privasi data terjaga. | Default — keseimbangan observability dan privasi. |
| **B — Google Play Vitals + Log Lokal Saja** | Nol integrasi pihak ketiga untuk telemetri; Google Play Vitals menangkap ANR dan crash native secara otomatis. | Jika Project Owner memilih zero third-party telemetry; cocok jika resource implementasi terbatas. |
| **C — Full Session Replay / Telemetri Penuh** | *(Ditolak — berisiko merekam layar saldo dan transaksi sensitif, melanggar DEC-021)* | Tidak tersedia. |

### Perhatian Khusus: Privasi & DEC-021

Aturan wajib untuk monitoring MONERA (tidak dapat dikompromikan):
1. **Tidak boleh** mengirim nominal transaksi (dalam format apapun) ke layanan monitoring.
2. **Tidak boleh** mengirim nama dompet, nama kategori, deskripsi transaksi, atau identitas pengguna.
3. **Tidak boleh** mengaktifkan session replay atau screen recording.
4. Pesan error harus berisi **jenis error dan lokasi kode** — bukan nilai input pengguna.

Contoh yang DILARANG: `Error: amount 50000 melebihi budget` → Ini membocorkan nominal.
Contoh yang DIIZINKAN: `Error: BudgetValidationError in BudgetModule.checkLimit()` → Aman.

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — Sentry PII-Scrubbed** | Implementasi `beforeSend` yang tidak lengkap dapat bocorkan data finansial secara tidak sengaja. | 🟡 Sedang (mitigasi: code review wajib untuk setiap penambahan log) |
| **B — Play Vitals + Log Lokal** | Error non-fatal (gagal sync, corrupt outbox) tidak terdeteksi; debugging produksi sangat terbatas. | 🟡 Sedang |

### Dampak Jangka Panjang

- **Sentry** memungkinkan deteksi regresi cepat setelah update — krusial saat MONERA mulai digunakan oleh pengguna nyata dengan data finansial sungguhan.
- **Play Vitals saja** memadai untuk crash fatal native, tetapi buta terhadap JavaScript errors, sync failures, dan SQLite migration errors yang bisa merusak data tanpa crash.

---

### ✍️ Kolom Keputusan Project Owner — TQ-007

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (Error Boundary + Logger + Sentry PII-Scrubbed sebelum rilis publik) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (tentukan modifikasi di bawah) | ✏️ **DIPILIH** |
| ❌ REJECT RECOMMENDATION (Pilih Play Vitals + Log Lokal saja) | ⬜ |
| ⏸️ DEFER DECISION (tentukan untuk MVP internal; Sentry bisa ditambahkan sebelum rilis publik) | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-028`):**

```
APPROVED WITH MODIFICATION: Monitoring esensial meliputi Error Boundary, Local Logger, Google Play
Vitals untuk Android, serta App Store Connect Crash Reports/Xcode Organizer untuk iOS. Sentry bersifat
opsional selama development, tetapi wajib dievaluasi dan disiapkan sebelum rilis publik dengan PII
scrubber aktif, session replay nonaktif, serta larangan mengirim data finansial dan informasi pribadi.
```

---

---

## TQ-008 — Format Aset Visual 2.5D Cute Glossy Mone & Ikon UI

### Latar Belakang

`assets/` direktori saat ini **kosong** — belum ada satu pun aset Mone. Arah visual resmi (DEC-005, DEC-015, DEC-016) adalah **2.5D Cute Glossy** untuk Mone Logo & Mone Mascot, sementara Application UI tetap clean, modern, dan ringan. Keputusan format aset menentukan pipeline produksi ilustrasi (alat desain yang digunakan ilustrator), ukuran APK, dan performa di Android entry-level.

### Rekomendasi Utama

**WebP/PNG transparan teroptimasi** (via `expo-image`) untuk Mone Logo & Mone Mascot + **Lottie JSON** secara selektif untuk animasi micro-interaction / onboarding + **`lucide-react-native`** (SVG vektor) untuk ikon Application UI.

### Alternatif

| Komponen | Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- | :--- |
| **Mone Static** | WebP/PNG (@1x/@2x/@3x) | Paling mudah diproduksi ilustrator; kompatibel penuh Android/iOS/Web; ukuran kecil dengan WebP. | Default untuk logo, mascot statik, dan pose Mone. |
| **Mone Animated** | Lottie JSON (selektif) | Animasi path ringan; dipakai hanya pada onboarding, achievement, dan empty states. | Jika ilustrator mengekspor dari After Effects / Lottie Figma. |
| **Mone Animated** | Rive (State Machine) | Animasi interaktif berbasis state; ekspresi Mone dapat berubah sesuai konteks. | Jika Project Owner menginginkan Mone yang sangat interaktif dan ilustrator memiliki keahlian Rive. |
| **Mone Full 3D** | GLB/Three.js | *(Ditolak — bertentangan dengan DEC-005 "2.5D Cute Glossy")* | Tidak tersedia. |
| **Ikon UI** | `lucide-react-native` | SVG vektor; 1500+ ikon konsisten; MIT license; ringan. | Default. |
| **Ikon UI** | `@expo/vector-icons` | Bundle besar (> 30 icon families); tidak direkomendasikan jika hanya butuh satu gaya ikon. | Hanya jika gaya ikon spesifik yang tidak ada di lucide diperlukan. |

### Perhatian Khusus: Perbedaan Mone Logo, Mone Mascot, dan Application UI

Ini keputusan penting yang memengaruhi pipeline produksi:

| Komponen | Gaya Visual | Format Aset | Peran |
| :--- | :--- | :--- | :--- |
| **Mone Logo** | 2.5D Cute Glossy | WebP/PNG (ikon app store, splash screen) | App icon (512×512, adaptive icon Android) |
| **Mone Mascot** | 2.5D Cute Glossy | WebP/PNG statik + Lottie animasi selektif | Onboarding, empty states, gamifikasi |
| **Application UI** | Clean, modern, ringan | SVG vektor (`lucide-react-native`) + RN native components | Navigasi, tombol, daftar transaksi |

> [!IMPORTANT]
> Application UI **tidak boleh** menggunakan elemen 2.5D Cute Glossy secara global — hanya selektif untuk highlight atau decorative elements jika disetujui. Mone hadir secara kontekstual (onboarding, achievement, empty state), bukan di setiap layar.

### Perhatian Khusus: Performa Android Entry-Level

Target pengguna MONERA adalah mahasiswa dan pekerja Indonesia — sebagian menggunakan Android entry-level (RAM 3–4 GB, storage internal terbatas). Panduan aset:
1. **Wajib gunakan WebP** (bukan PNG) untuk aset ilustrasi — biasanya 25–35% lebih kecil dari PNG tanpa kehilangan kualitas yang terlihat.
2. **Budget ukuran aset per layar:** Maks 200 KB total aset gambar per layar untuk menghindari jank scroll.
3. **Jangan taruh Lottie di dalam `FlatList`** — animasi dalam daftar panjang dapat menurunkan FPS drastis di Android entry-level.
4. **`expo-image`** wajib digunakan (bukan komponen `Image` bawaan RN) untuk lazy loading, caching, dan progressive loading.

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **WebP/PNG + Lottie selektif** | APK membengkak jika aset tidak dikompresi; Lottie di FlatList menyebabkan jank. Mitigasi: budget aset + tooling kompresi. | 🟢 Rendah (dengan konvensi yang jelas) |
| **Rive** | Membutuhkan keahlian khusus ilustrator Rive; runtime tambahan. Risiko tinggi jika illustrator tidak familiar. | 🟠 Sedang-Tinggi |

### Dampak Jangka Panjang

- Keputusan format aset menentukan **tooling wajib ilustrator** (After Effects + Lottie plugin vs Figma vs Rive Studio vs alat 2.5D lainnya).
- **Pipeline Lottie** lebih mudah diadopsi karena After Effects adalah alat standar industri ilustrasi.
- **Pipeline Rive** memberikan interaktivitas lebih kaya tetapi membutuhkan investasi belajar desainer dan runtime dependency tambahan.

---

### ✍️ Kolom Keputusan Project Owner — TQ-008

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (WebP/PNG + Lottie selektif + lucide-react-native) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (mis. Rive untuk Mone Mascot; lucide untuk ikon) | ✏️ **DIPILIH** |
| ❌ REJECT RECOMMENDATION | ⬜ |
| ⏸️ DEFER DECISION (tunggu ketersediaan ilustrator dan tooling mereka) | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-029`):**

```
APPROVED WITH MODIFICATION: Menggunakan WebP sebagai format aset utama, `expo-image`, dan
`lucide-react-native`. Lottie hanya digunakan secara selektif dan opsional. Placeholder diperbolehkan
selama development, tetapi aset identitas utama Mone wajib tersedia sebelum MVP.
```

---

---

## TQ-009 — Initial Git Commit & Pembersihan Legacy Workspace

### Latar Belakang

Git sudah diinisialisasi di branch `main` dengan 0 commit. `.gitignore` terverifikasi aktif (`.env` dan `node_modules/` tidak ter-track). Backup eksternal terverifikasi SHA-256 — 53/53 file tersimpan aman di `c:\Users\Hype\Downloads\monera-backups\monera-v2-reset-backup-20261125-211831`. Folder `monera/` terkonfirmasi sebagai snapshot duplikat prototipe Expo 51 lama tanpa file unik.

Workspace saat ini masih berisi:
- Kode prototipe JavaScript lama (`app/`, `src/`, `package.json`, `app.json`, dll.)
- `node_modules/` lama (~341 MB, sudah ter-ignore oleh `.gitignore`)
- Folder duplikat `monera/` (prototipe lama Expo 51)
- `docs/` yang sudah berisi seluruh dokumentasi arsitektur resmi

### Rekomendasi Utama

**Two-Step Clean Baseline:**

**Langkah 1 — Initial Commit (tidak memerlukan cleanup dulu):**
Commit ke `main` hanya fondasi aman:
- `.gitignore` (sudah terverifikasi aktif)
- `.env.example` (template dengan placeholder, bukan nilai asli)
- Seluruh `docs/*.md` (8 dokumen arsitektur resmi)

Ini menciptakan checkpoint Git pertama yang bersih — riwayat proyek resmi dimulai dari dokumentasi, bukan dari kode prototipe JS lama.

**Langkah 2 — Cleanup Legacy (memerlukan persetujuan eksplisit Project Owner):**
Setelah initial commit, hapus dari root workspace (bukan dari Git — karena tidak pernah di-commit):
- Direktori `app/` (kode prototipe lama)
- Direktori `src/` (kode prototipe lama)
- File `package.json`, `package-lock.json`, `app.json`, `babel.config.js`, `README.md` (prototipe lama)
- Direktori `node_modules/` (~341 MB — membebaskan ruang disk C:)
- Direktori `.expo/` (cache lama)
- Direktori `monera/` (duplikat prototipe Expo 51)

**Langkah 3 — Bootstrap Baru (hanya setelah Langkah 2 disetujui & Stage 5 selesai):**
Bootstrap proyek baru via feature branch `chore/expo-ts-bootstrap` menggunakan `npx create-expo-app`.

### Alternatif

| Opsi | Deskripsi | Kapan Dipilih |
| :--- | :--- | :--- |
| **A — Two-Step Clean Baseline (Rekomendasi)** | Initial commit `docs/` + `.gitignore` di `main`, lalu cleanup legacy dengan persetujuan. | Default. |
| **B — Archive Branch** | Sebelum cleanup, buat branch `archive/legacy-prototype` yang berisi commit seluruh kode lama, lalu hapus dari `main`. | Jika Project Owner ingin kode prototipe lama dapat diakses di dalam Git (bukan hanya di backup eksternal). |
| **C — Commit semua dulu** | Commit semua file termasuk prototipe lama ke `main`, baru hapus di commit kedua. | Tidak direkomendasikan — `main` akan mengandung riwayat kode duplikat `monera/` yang sudah ditolak oleh DEC-008. |
| **D — Hapus dulu tanpa commit** | Hapus file lama terlebih dahulu, baru commit. | Tidak direkomendasikan — kehilangan checkpoint Git untuk dokumentasi yang sudah ada. |

### Perhatian Khusus: Keamanan Backup

Sebelum cleanup diizinkan, kondisi berikut harus terpenuhi:
1. ✅ Backup eksternal terverifikasi SHA-256 — **sudah terpenuhi** (53/53 file, path: `c:\Users\Hype\Downloads\monera-backups\monera-v2-reset-backup-20261125-211831`).
2. ✅ `.env` lokal tidak akan ter-commit ke Git — **sudah terpenuhi** (`.gitignore` aktif, `(.env)` tercantum).
3. ✅ Initial commit Git telah dilakukan — **belum terpenuhi** (menunggu persetujuan TQ-009).
4. ⬜ Project Owner menyetujui cleanup secara eksplisit — **menunggu keputusan ini**.

### Risiko per Opsi

| Opsi | Risiko Utama | Tingkat Risiko |
| :--- | :--- | :---: |
| **A — Two-Step Clean Baseline** | Jika file `.env` lokal terhapus saat cleanup, Supabase credentials yang sudah diisi hilang (meskipun saat ini masih kosong). Mitigasi: verifikasi `.gitignore` aktif sebelum cleanup; backup `.env` lokal terpisah. | 🟢 Rendah |
| **B — Archive Branch** | Menambah satu langkah lebih; branch archive menggunakan ruang repo tetapi memberikan aksesibilitas kode lama via Git. | 🟢 Rendah |
| **C — Commit Legacy ke main** | `main` terkontaminasi riwayat kode duplikat yang sudah ditolak. | 🟡 Sedang |
| **D — Hapus Tanpa Commit** | Jika terjadi error saat cleanup, tidak ada titik rollback Git. | 🟠 Sedang-Tinggi |

### Dampak Jangka Panjang

- **Initial commit yang bersih** memastikan riwayat Git MONERA dimulai dari dokumentasi arsitektur — bukan dari kode prototipe yang sudah usang.
- **Pembersihan `node_modules/` lama (~341 MB)** membebaskan ruang disk C: yang kritis untuk `npm install` bersih pada bootstrap project baru.
- **Tanpa cleanup**, bootstrap proyek baru akan tercampur dengan file lama dan menyulitkan navigasi codebase.

---

### ✍️ Kolom Keputusan Project Owner — TQ-009

| Pilihan Keputusan | Tandai Pilihan |
| :--- | :---: |
| ✅ APPROVE RECOMMENDATION (Initial commit `docs/` + `.gitignore` di `main`, lalu cleanup legacy) | ⬜ |
| ✏️ APPROVE WITH MODIFICATION (mis. buat archive branch sebelum cleanup) | ✏️ **DIPILIH** |
| ❌ REJECT RECOMMENDATION | ⬜ |
| ⏸️ DEFER DECISION | ⬜ |

**Sub-Keputusan Spesifik yang Diperlukan:**

| Sub-Keputusan | Pilihan | Tandai |
| :--- | :--- | :---: |
| Kode prototipe lama di Git? | Buat `archive/legacy-prototype` branch sebelum cleanup | ✅ **DIPILIH** |
| Kode prototipe lama di Git? | Tidak perlu — backup eksternal SHA-256 sudah cukup | ⬜ |
| `.env` lokal saat cleanup | Backup `.env` lokal secara terpisah sebelum cleanup | ✅ **DIPILIH (lindungi & verifikasi `.env`)** |
| `.env` lokal saat cleanup | `.env` sudah kosong — tidak perlu backup tambahan | ⬜ |

**Catatan & Instruksi Project Owner (2026-11-26 — `DEC-030`):**

```
APPROVED WITH MODIFICATION: Menggunakan urutan initial documentation commit pada `main`,
pembuatan branch `archive/legacy-prototype`, verifikasi backup eksternal, perlindungan `.env`,
dan cleanup terkendali. Seluruh file legacy harus dipastikan aman dan dapat dipulihkan sebelum
penghapusan apa pun dilakukan.
```

---

---

## Ringkasan Akhir & Langkah Selanjutnya

### Status Keputusan

Setelah Project Owner mengisi seluruh 9 kolom keputusan di atas, perbarui tabel ringkasan di bagian atas dokumen ini dengan status aktual:

| Status | Simbol | Arti |
| :--- | :---: | :--- |
| Belum diisi | ⬜ | Project Owner belum memberikan keputusan |
| Approve | ✅ | Rekomendasi disetujui sebagaimana adanya |
| Approve with Modification | ✏️ | Disetujui dengan catatan spesifik |
| Reject | ❌ | Rekomendasi ditolak; pilihan alternatif tercatat |
| Defer | ⏸️ | Ditunda; kondisi dan tenggat tercatat |

### Yang Terjadi Setelah Semua TQ Dijawab

**Jika semua TQ disetujui (atau disetujui dengan modifikasi):**
→ Lanjut ke **Stage 5 — Master Blueprint & Technical Specifications** yang mencakup:
- Modular Monolith Architecture — batas modul, kontrak, dan event bus.
- PostgreSQL schema + RLS policies (Supabase).
- SQLite local schema + migrasi strategy.
- Offline sync protocol & conflict resolution spec.
- Security spec (PIN, biometric, SecureStore).
- PRD untuk 10 modul MVP + sistem gamifikasi Mone.
- Design System (HEX palette mint/teal, typography tokens, spacing, border radius).
- 2.5D Mone asset pipeline specification.

**Jika ada TQ yang di-Defer:**
→ Tahap berikutnya bisa dimulai secara parsial (hanya bagian yang tidak bergantung pada keputusan yang di-defer).

**Jika ada TQ yang di-Reject:**
→ Rekomendasi alternatif yang dipilih Project Owner menjadi landasan Master Blueprint.

---

> [!NOTE]
> Dokumen ini disusun pada Stage 4.2 dan **tidak mengubah** `DECISIONS.md`, status TQ apapun, source code, konfigurasi, atau dependency. Seluruh isi bersifat PROPOSED dan menunggu keputusan resmi Project Owner.

---

**Disusun oleh:** Senior Software Architect & Product Architect (AI)
**Disetujui oleh:** **Project Owner MONERA** *(Persetujuan resmi via sesi keputusan 2026-11-26, tercatat sebagai `DEC-022` s.d. `DEC-030`)*
**Tanggal Persetujuan:** **2026-11-26**
