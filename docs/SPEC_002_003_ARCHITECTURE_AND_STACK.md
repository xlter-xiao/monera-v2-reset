# MONERA — Technical Stack & Modular Monolith Architecture (`SPEC-002` & `SPEC-003`)

**Cakupan:** `SPEC-002` (Evaluasi & Baseline Teknis Stack) dan `SPEC-003` (Arsitektur Modular Monolith & State Management)  
**Tanggal Penyusunan:** 2026-11-26  
**Keputusan Terkait:** `DEC-017`, `DEC-018`, `DEC-022`, `DEC-023`, `DEC-026`, `DEC-027`

---

## BAGIAN A — `SPEC-002`: Baseline Teknis Stack & Matriks Kompatibilitas

### 1. Stack Resmi yang Ditetapkan

| Lapisan | Teknologi Baseline | Peran & Alasan Teknis | Batasan & Konsekuensi |
| :--- | :--- | :--- | :--- |
| **Runtime & Framework** | **Expo SDK 58**, React `19.3.0`, React Native `0.88.1` | Baseline modern dengan dukungan iOS 27, Hermes Engine, dan umur dukungan Play Store/App Store panjang (`DEC-022`). | Wajib lolos `npx expo install --check` & `npx expo-doctor` saat bootstrap. |
| **Bahasa** | **TypeScript (`strict: true`)** | Keamanan tipe untuk perhitungan uang (*integer minor units*), kontrak port, dan payload sync. | `tsconfig.json` wajib mengaktifkan `strict`, `noUncheckedIndexedAccess`, dan path aliases `@/*`. |
| **Routing** | **Expo Router (`~58.x`)** | File-based routing lintas Android, iOS, dan Web dengan *deep linking* & *route guards* (PIN lock & onboarding). | `@react-navigation/native` & `bottom-tabs` v6 dari prototipe lama **wajib dihapus** karena tidak diperlukan Expo Router 58. |
| **Local DB (Mobile)** | **`expo-sqlite` + Drizzle ORM** | Penyimpanan relasional ACID offline-first dengan migrasi SQL terversi (`DEC-023`). | Hanya untuk Android & iOS; tidak dipakai di target Web MVP. |
| **Cloud & Web DB** | **Supabase** (`@supabase/supabase-js` v2) | Backend PostgreSQL + RLS + Auth untuk sinkronisasi Mobile dan akses *cloud-first* Web (`DEC-020`, `DEC-023`). | Membutuhkan koneksi internet pada Web pendamping; kunci `service_role` dilarang di klien. |
| **State & Query** | **TanStack Query + Zustand** | Pemisahan tegas antara *async database cache* (TanStack Query) dan *ephemeral UI/session state* (Zustand) (`DEC-026`). | Zustand dilarang menyimpan data ledger persisten. |
| **Keamanan Lokal** | `expo-secure-store`, `expo-local-authentication`, `expo-crypto` | Keystore/Keychain untuk token & PIN hash+salt, biometrik, dan generator UUIDv4/v7 kriptografis. | Pada Web tidak tersedia Keystore native; sesi dikelola Supabase Auth browser session yang aman. |
| **Aset & UI Icons** | `expo-image`, `lucide-react-native`, `react-native-svg`, `react-native-reanimated` | Rendering WebP efisien (`expo-image`) dan ikon vektor ringan (`lucide-react-native`). Lottie (`lottie-react-native`) bersifat opsional/selektif (`DEC-029`). | Tidak memakai `react-native` `Image` standar untuk aset Mone atau paket `@expo/vector-icons` yang membengkakkan bundle. |
| **Testing** | Jest + `@testing-library/react-native` | Pengujian logika moneter, repository SQLite, dan alur UI kritis. | Wajib terpasang sejak fase bootstrap proyek. |

### 2. Gerbang Validasi Bootstrap (`DEC-022`)
Pada tahap bootstrap (`Stage 6B`), developer **wajib** menjalankan:
1. `npx expo install` untuk seluruh paket native Expo agar versi dipastikan selaras dengan SDK 58.
2. `npx expo-doctor` dan `npx expo install --check` hingga seluruh pemeriksaan berstatus hijau.
3. **Aturan Eskalasi Wajib:** Apabila `npx expo-doctor` atau build Development Client menemukan ketidakcocokan library wajib pada SDK 58, **hentikan proses** dan minta persetujuan Project Owner sebelum mengganti versi SDK.

### 3. Matriks Perilaku Lintas Platform (Android → iOS → Web)

| Kapabilitas | Android (Prioritas 1) | iOS (Prioritas 2) | Web Pendamping (Prioritas 3) |
| :--- | :--- | :--- | :--- |
| **Penyimpanan Utama** | `expo-sqlite` + Drizzle (Offline-first) | `expo-sqlite` + Drizzle (Offline-first) | Supabase Cloud-first (Online) |
| **Sinkronisasi** | `sync_outbox` + Background/Manual Sync | `sync_outbox` + Background/Manual Sync | Langsung ke PostgreSQL (RLS) |
| **Kredensial & PIN** | Android Keystore (`expo-secure-store`) | iOS Keychain (`expo-secure-store`) | Sesi Supabase Auth (tanpa PIN di `localStorage`) |
| **Biometrik** | BiometricPrompt (Fingerprint/Face) | FaceID / TouchID | Fallback ke re-autentikasi akun Web |
| **Ekspor File** | `expo-file-system` + `expo-sharing` | `expo-file-system` + `expo-sharing` | Browser Blob Download & File Picker |
| **Monitoring Native** | Google Play Vitals | App Store Connect / Xcode Organizer | Browser Console + Sentry Web (pra-rilis) |

---

## BAGIAN B — `SPEC-003`: Arsitektur Modular Monolith & State Management

### 1. Struktur Direktori Target

```text
monera/
├── app/                          # Expo Router screens & layouts (hanya routing & wiring UI)
│   ├── _layout.tsx               # Root Providers (QueryClient, ErrorBoundary, Theme, AuthGate)
│   ├── (auth)/                   # Login, Register, Guest-to-Cloud Link
│   ├── (onboarding)/             # Skippable Guided Onboarding
│   ├── (lock)/                   # PIN & Biometric Lock Screen
│   └── (tabs)/                   # Navigasi utama MVP (Dashboard, Transaksi, Aset, Anggaran, Lainnya)
├── src/
│   ├── core/                     # Primitif domain murni (NOL dependency ke React/RN/Expo/Supabase)
│   │   ├── money/                # Integer minor unit math, currency formatting, parser lokal ID
│   │   ├── errors/               # Typed DomainError, ValidationError, SyncConflictError
│   │   ├── events/               # Interface EventBus & definisi StructuredDomainEvents
│   │   ├── ports/                # DatabasePort, SecureStoragePort, AuthLockPort, FilePortabilityPort, LoggerPort
│   │   └── types/                # Branded types (MinorUnits, EntityId, OwnerScopeId, AssetTypeEnum)
│   ├── infrastructure/           # Implementasi teknis dari src/core/ports/
│   │   ├── db/
│   │   │   ├── sqlite/           # Mobile: koneksi expo-sqlite, schema Drizzle, migrasi terversi, repository
│   │   │   └── supabase/         # Web adapter & Cloud RPC client untuk sync
│   │   ├── security/             # SecureStore adapter, PIN PBKDF2/hash verifier, Biometric adapter
│   │   ├── sync/                 # Outbox processor, retry backoff, delta pull engine
│   │   ├── monitoring/           # StructuredLocalLogger (redacted) & Sentry PII-scrubbed adapter
│   │   └── portability/          # CSV/JSON serializer, validator impor, share/download adapter
│   ├── shared/                   # Design system tokens, komponen UI ringan, Mone presenter, hooks utilitas
│   │   ├── theme/                # Palet Mint/Teal Light & Dark, typography, spacing, radius
│   │   ├── ui/                   # Button, Card, MoneyInput, EmptyState, BottomSheet, ErrorFallback
│   │   └── mone/                 # Komponen MoneMascot (WebP + Lottie opsional selektif)
│   └── modules/                  # 10+ Modul Domain Independen (Modular Monolith)
│       ├── dashboard/            # Ringkasan saldo, arus kas bulan berjalan, quick actions
│       ├── assets/               # Asset Studio & 6 jenis aset tetap (Dompet, dll.)
│       ├── transactions/         # Pencatatan pemasukan, pengeluaran, transfer, reversal
│       ├── categories/           # Kategori default & kustom transaksi (bukan kategori aset)
│       ├── budgeting/            # Alokasi anggaran & monitoring realisasi
│       ├── saving-jar/           # Target tabungan & alokasi dana
│       ├── debt-credit/          # Utang & piutang personal + cicilan
│       ├── credit-paylater/      # Kartu kredit & PayLater (limit, tagihan, jatuh tempo)
│       ├── payment-scheduling/   # Jadwal tagihan berulang & pengingat jatuh tempo
│       ├── reports/              # Laporan & analitik keuangan dasar
│       ├── gamification/         # Mone XP, level, achievement, koleksi non-manipulatif
│       ├── settings/             # Profil, akun, PIN/biometrik, ekspor/impor, hapus akun
│       ├── business-pos/         # Shell awal fase bertahap (Bisnis & POS)
│       └── investments/          # Shell awal fase bertahap (Aset Investasi)
├── supabase/                     # Konfigurasi & fungsi server Supabase (AUD-05)
│   ├── migrations/               # Migrasi SQL PostgreSQL & RLS policies
│   └── functions/                # Edge Functions (mis. delete-account dengan service_role server-side)
└── assets/                       # Aset lokal statis (WebP Mone Logo/Mascot, font Plus Jakarta Sans)
```

### 2. Aturan Batas Modul & Dependency Contracts (`DEC-018`)

1. **Arah Dependensi Satu Arah:**
   - `app/` → `modules/*/public` & `shared/`
   - `modules/*` → `core/` & `shared/` & *public contract* modul lain yang diizinkan (via service/event, **bukan** internal state atau internal DB query).
   - `infrastructure/*` → mengimplementasikan interface di `core/ports/`.
   - `core/` → **murni TypeScript**, dilarang mengimpor `react`, `react-native`, `expo-*`, `drizzle-orm`, atau `@supabase/supabase-js`.
2. **Kepemilikan Data Terpusat per Modul:**
   - Setiap modul hanya boleh memodifikasi tabel miliknya melalui repository contract di `DatabasePort`.
   - Contoh: modul `budgeting` **dilarang** mengubah tabel `transactions`; modul `budgeting` cukup membaca agregasi transaksi atau mendengarkan event `TransactionRecorded`.
3. **Komunikasi Hybrid (API Kontrak + Structured Event Bus):**
   - **Synchronous/Async Query Contract:** Untuk pembacaan lintas modul (mis. `reports` membaca ringkasan dari `TransactionsQueryPort` & `AssetsQueryPort`).
   - **Structured Domain Events (Async/In-Process):** Setiap mutasi penting menerbitkan event bertipe tetap agar modul lain bereaksi secara longgar (*decoupled*) sekaligus memicu invalidasi cache TanStack Query.

### 3. Katalog Structured Domain Events

| Nama Event | Penerbit | Payload Minimum (Bebas Data Sensitif di Log) | Konsumen & Reaksi |
| :--- | :--- | :--- | :--- |
| `TransactionRecorded` | `transactions` | `transactionId`, `type`, `assetType`, `walletId`, `categoryId`, `occurredAt` | `assets` (update cached saldo view), `budgeting` (invalidasi progress), `dashboard`, `reports`, `gamification` (cek milestone pencatatan), `sync` (bangun outbox worker). |
| `TransactionReversed` | `transactions` | `originalTxId`, `reversalTxId`, `walletId` | `assets`, `budgeting`, `dashboard`, `reports` (re-kalkulasi realisasi). |
| `AssetUpdated` | `assets` | `assetId`, `assetType`, `action` | `dashboard`, `reports`, `payment-scheduling`. |
| `GoalContributed` | `saving-jar` | `jarId`, `walletId`, `completed` | `assets`, `gamification` (reward XP pencapaian target), `dashboard`. |
| `DebtSettled` | `debt-credit` / `credit-paylater` | `recordId`, `assetType`, `fullyPaid` | `dashboard`, `payment-scheduling`, `gamification`. |
| `SyncCompleted` | `infrastructure/sync` | `pushedCount`, `pulledCount`, `conflictCount`, `syncedAt` | Semua modul aktif (invalidasi TanStack Query keys terkait). |
| `SessionScopeChanged` | `settings` / `auth` | `previousScope`, `newScope` | Clear/reset TanStack Query cache & Zustand ephemeral state agar data antar akun tidak pernah tercampur. |

### 4. Fault Isolation (Isolasi Kegagalan)
- Setiap tab utama dan kartu/widget independen di `Dashboard` dibungkus `ModuleErrorBoundary`.
- Jika satu modul (mis. grafik analitik atau widget gamifikasi) mengalami runtime error, pengguna tetap dapat mencatat transaksi, mengecek saldo dompet, dan mengakses pengaturan/ekspor data tanpa aplikasi tertutup paksa (*crash*).

### 5. Arsitektur State Management & Data Flow (`DEC-026`)

| Jenis State | Pengelola Resmi | Aturan Keras |
| :--- | :--- | :--- |
| **Persistent Financial Data** (saldo, transaksi, anggaran, utang, aset) | **SQLite Lokal (Mobile)** / **PostgreSQL Supabase (Web)** | Satu-satunya *source of truth*. Dilarang diduplikasi ke Zustand `persist`. |
| **Async Query Cache & Loading State** | **TanStack Query** (`@tanstack/react-query`) | Query key distandardisasi per `ownerScopeId` dan modul, mis: `['transactions', scopeId, monthKey]`. Diinvalidasi oleh mutasi atau `EventBus`. |
| **Ephemeral UI & Session State** | **Zustand** (in-memory, non-persisted untuk data uang) | Hanya untuk: status PIN lock terbuka/terkunci, filter UI sementara, modal/bottom sheet state, status koneksi/sync indicator, dan preferensi tema lokal. |

### 6. Acceptance Criteria `SPEC-002` & `SPEC-003`
- [ ] `npx expo-doctor` dan `tsc --noEmit` lulus tanpa error setelah bootstrap.
- [ ] Tidak ada import `@react-navigation/*` langsung di codebase baru.
- [ ] Dependency linter (mis. aturan ESLint `no-restricted-imports`) memblokir import langsung antar folder `modules/*` selain melalui kontrak publik/events dan memblokir import library UI di `src/core/`.
- [ ] Pembersihan penuh TanStack Query cache terbukti terjadi otomatis setiap event `SessionScopeChanged` diterbitkan.
