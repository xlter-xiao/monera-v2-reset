# MONERA — Decisions Log

Dokumen ini mencatat seluruh keputusan resmi (**Approved / Final**) sekaligus memisahkannya secara tegas dari **detail implementasi yang masih memerlukan spesifikasi, perancangan, dan validasi teknis** sebelum pengkodean dimulai.

---

## 1. Keputusan Resmi Proyek (Final / Approved)

> **Catatan penomoran:** `DEC-001` s.d. `DEC-006` dipertahankan dari fondasi awal. `DEC-007` s.d. `DEC-021` merupakan keputusan resmi Project Owner atas penyelesaian `OQ-001` s.d. `OQ-015` pada 2026-11-25.

### 1.1 Identitas, Branding & Tata Kelola Awal (`DEC-001` – `DEC-006`)

| ID | Kategori | Keputusan | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-001` | Identitas | Nama aplikasi resmi adalah **MONERA** dengan filosofi **Money + Era**. | Final | Project Owner |
| `DEC-002` | Branding | Tagline resmi aplikasi adalah **A New Era of Finance**. | Final | Project Owner |
| `DEC-003` | Produk | Jenis aplikasi adalah **Personal Finance Management**. | Final | Project Owner |
| `DEC-004` | Branding | Maskot resmi adalah **Mone**, seekor kucing putih dengan aksen *mint* dan *teal* yang membawa koin emas. | Final | Project Owner |
| `DEC-005` | Branding | Logo aplikasi menggunakan **Mone** sebagai ikon utama **tanpa tulisan MONERA**, bergaya **2.5D Cute Glossy** (*dimensional illustration* dengan volume & *shading* lembut, *glossy* secukupnya, bukan *full 3D character rendering*). *(Revisi klarifikasi 2026-11-25 dari redaksi awal "3D cute glossy".)* | Final | Project Owner |
| `DEC-006` | Tata Kelola | Fase dokumentasi fondasi berjalan terpisah dari implementasi: dilarang menulis kode aplikasi, UI, menginstal dependency, mengubah konfigurasi, membuat database, atau menghapus/mengubah file eksisting tanpa persetujuan eksplisit Project Owner. | Final | Project Owner |

### 1.2 Workspace & Codebase (`DEC-007` – `DEC-009`)

| ID | Ref | Keputusan | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-007` | `OQ-001` | **Full Rebuild dari Nol:** MONERA akan dibangun ulang dari nol. Codebase React Native + Expo eksisting bukan fondasi implementasi resmi yang wajib dipertahankan dan hanya boleh digunakan sebagai referensi **setelah diaudit**. | Final | Project Owner |
| `DEC-008` | `OQ-002` | **Root Workspace & Folder Duplikat `monera/`:** Root workspace (`c:\Users\Hype\Downloads\monera-v2-reset`) tetap menjadi lokasi kerja utama. Folder bersarang `monera/` tidak digunakan sebagai root project, namun tidak boleh dihapus atau diarsipkan sebelum pemeriksaan isi, backup, dan persetujuan eksplisit. | Final | Project Owner |
| `DEC-009` | `OQ-003` | **Standar Git & Repository:** Git wajib digunakan sebelum pengembangan dimulai dengan branch utama `main`, *feature branches* untuk pengembangan fitur, commit yang deskriptif dan terstruktur, `.gitignore` yang aman, serta larangan keras memasukkan `.env`, credentials, API keys, atau secrets ke repository. | Final | Project Owner |

### 1.3 Produk, Pengguna & Pengalaman (`DEC-010` – `DEC-014`)

| ID | Ref | Keputusan | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-010` | `OQ-004` | **Target Pengguna:** Pengguna individu di Indonesia (khususnya mahasiswa, pekerja, dan masyarakat umum) untuk pengelolaan keuangan pribadi. Aplikasi harus mudah bagi pemula namun memiliki kedalaman fitur untuk pengelolaan keuangan yang lebih kompleks. | Final | Project Owner |
| `DEC-011` | `OQ-005` | **MVP Scope & 6 Jenis Aset Tetap:** MVP wajib mencakup 10 modul: (1) Dashboard keuangan, (2) Asset Studio & manajemen dompet, (3) Pencatatan transaksi, (4) Kategori transaksi, (5) Budgeting, (6) Saving Jar, (7) Debt & Credit, (8) Kartu Kredit & PayLater, (9) Payment Scheduling, (10) Laporan & analitik keuangan dasar. **Bisnis & POS** serta **Aset Investasi** tetap bagian resmi produk/Asset Studio dengan pengembangan fungsional lengkap bertahap setelah fondasi transaksi dan keuangan stabil. **Enam jenis aset resmi bersifat tetap** (*Dompet, Bisnis & POS, Kartu Kredit & PayLater, Saving Jar, Utang Piutang, Aset Investasi*); dilarang menambah kategori aset kustom di luar enam jenis tersebut. | Final | Project Owner |
| `DEC-012` | `OQ-006` | **Peran Mone & Prinsip Gamifikasi:** Mone adalah maskot interaktif dan pendamping UX (*onboarding guide*, *contextual assistant*, *empty states*, *feedback* & *micro-interactions*, *achievement*, XP & level, koleksi & gamifikasi bertahap). Gamifikasi dilarang mendorong pengeluaran yang tidak diperlukan atau memanipulasi perilaku finansial pengguna. | Final | Project Owner |
| `DEC-013` | `OQ-007` | **Mata Uang & Bahasa:** Rilis pertama berfokus pada **IDR** dan **Bahasa Indonesia**, namun arsitektur sistem wajib dirancang agar dapat diperluas ke *multi-currency* dan *multi-language* tanpa membangun ulang fondasi aplikasi. | Final | Project Owner |
| `DEC-014` | `OQ-008` | **Guided Onboarding:** Menggunakan *guided onboarding* yang dapat dilewati (*skippable*), mencakup pengenalan MONERA & Mone, pengaturan awal, pembuatan dompet pertama, pengenalan pencatatan transaksi, dan pengenalan fitur utama secara kontekstual, tanpa memaksa pengguna menyelesaikannya sebelum memakai aplikasi. | Final | Project Owner |

### 1.4 Branding & Design System (`DEC-015` – `DEC-016`)

| ID | Ref | Keputusan | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-015` | `OQ-009` | **Produksi Aset Mone & Pembedaan Logo/Maskot/UI:** Aset Mone diproduksi khusus untuk MONERA dengan gaya **2.5D Cute Glossy** (bukan *full 3D character rendering*). Seluruh pose dan ekspresi maskot wajib mempertahankan identitas konsisten: kucing putih, aksen *mint* dan *teal*, membawa koin emas, bentuk *cute/rounded/approachable*. **Application UI** tidak wajib 2.5D penuh; tetap mengutamakan *clean*, premium, modern, ringan, dengan elemen dimensional selektif tanpa membebani rendering. *(Revisi klarifikasi 2026-11-25 dari redaksi awal "3D cute glossy".)* | Final | Project Owner |
| `DEC-016` | `OQ-010` | **Fondasi Design System:** Identitas visual utama *mint* dan *teal*. Wajib mendukung *light mode*, *dark mode*, *design tokens* terpusat, *typography system*, *spacing system*, *radius & elevation system*, konsistensi komponen UI, *accessibility*, dan *responsive layout*. | Final | Project Owner |

### 1.5 Arsitektur Teknis, Data & Keamanan (`DEC-017` – `DEC-021`)

| ID | Ref | Keputusan | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-017` | `OQ-011` | **Prioritas Platform:** (1) **Android** sebagai platform rilis pertama, (2) **iOS** sebagai platform berikutnya, (3) **Web** sebagai platform pendamping. Arsitektur wajib mempertimbangkan pengembangan ketiga platform tersebut sejak awal. | Final | Project Owner |
| `DEC-018` | `OQ-012` | **Tech Stack & Modular Monolith:** Stack resmi adalah **React Native**, **Expo**, **TypeScript**, **Expo Router**, **Supabase** (kandidat backend resmi), dan **Modular Monolith Architecture** (*independent modules*, *centralized data ownership*, *hybrid API dan event-based communication*, *structured events*, *dependency contracts*, *orchestrated cross-module workflows*, *fault isolation*, *least-privilege access*, *extensibility*). Wajib menyusun evaluasi teknis kompatibilitas dependency, keamanan, performa, dan kebutuhan platform sebelum implementasi. | Final | Project Owner |
| `DEC-019` | `OQ-013` | **Local-First + Cloud Sync Opsional:** Aplikasi harus berfungsi offline dengan data lokal sebagai inti UX; akun memungkinkan sinkronisasi lintas perangkat; perubahan offline harus memiliki mekanisme sinkronisasi aman, penanganan konflik eksplisit, dan jaminan tidak ada duplikasi transaksi akibat *retry* atau sinkronisasi berulang. | Final | Project Owner |
| `DEC-020` | `OQ-014` | **Backend & Database Supabase:** Supabase direncanakan sebagai fondasi backend meliputi PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS), dan isolasi data per pengguna. Detail schema, *authentication flows*, *policies*, *migration strategy*, dan *backup strategy* wajib dirancang sebelum implementasi produksi. Dilarang menyimpan credentials atau secrets di source code. | Final | Project Owner |
| `DEC-021` | `OQ-015` | **Keamanan, Privasi & Portabilitas Data:** Privasi data finansial adalah prioritas utama. Wajib memiliki PIN protection, biometric authentication (jika didukung perangkat), *secure local credential storage*, komunikasi jaringan terenkripsi, isolasi data & RLS, validasi input & proteksi manipulasi data, ekspor CSV & JSON, *backup & restore*, *account deletion*, dan *data deletion* sesuai permintaan pengguna. | Final | Project Owner |

### 1.6 Keputusan Teknis & Infrastruktur Resmi (`DEC-022` – `DEC-030` / Stage 4 Approval)

> **Catatan penomoran:** `DEC-022` s.d. `DEC-030` merupakan keputusan resmi Project Owner pada **2026-11-26** atas penyelesaian `TQ-001` s.d. `TQ-009` ([PROJECT_OWNER_DECISION_REVIEW.md](./PROJECT_OWNER_DECISION_REVIEW.md)).

| ID | Ref | Keputusan & Modifikasi Resmi | Status | Sumber |
| :--- | :--- | :--- | :--- | :--- |
| `DEC-022` | `TQ-001` | **Target Expo SDK 58 (Approved with Modification):** Proyek dibangun pada **Expo SDK 58** dengan syarat wajib lolos validasi kompatibilitas menggunakan `npx expo-doctor` dan pemeriksaan dependency saat fase bootstrap. Jika ditemukan *blocker* kompatibilitas, proses wajib dihentikan untuk meminta persetujuan Project Owner sebelum mengganti versi SDK. | Final | Project Owner |
| `DEC-023` | `TQ-002` | **Arsitektur Database Mobile & Web (Approved with Modification):** **Mobile** (Android & iOS) menggunakan **`expo-sqlite` + Drizzle ORM** dengan pendekatan *local-first*. **Web** menggunakan pendekatan *cloud-first* melalui **Supabase**. Antarmuka **`DatabasePort`** wajib memisahkan kontrak domain dari implementasi database masing-masing platform. | Final | Project Owner |
| `DEC-024` | `TQ-003` | **Keamanan Database Lokal — Layered Security (Approved with Modification):** Menggunakan `expo-secure-store` (token, secrets, PIN verifier), enkripsi OS perangkat, PIN/Biometric App Lock, dan konfigurasi `android:allowBackup="false"`, dengan mekanisme pemulihan serta migrasi data melalui **Cloud Sync** atau **ekspor CSV/JSON** (tanpa SQLCipher di MVP). Batas perlindungan keamanan wajib didokumentasikan secara realistis. | Final | Project Owner |
| `DEC-025` | `TQ-004` | **Sinkronisasi & Resolusi Konflik:** Menggunakan **append-only transaction ledger**, *outbox queue*, `idempotency_key`, *immutable reversal record* untuk koreksi transaksi, serta *Last-Write-Wins (LWW)* khusus untuk master data. *Timestamp* dan aturan sinkronisasi wajib mengikuti sumber server PostgreSQL yang tepercaya. | Final | Project Owner |
| `DEC-026` | `TQ-005` | **State Management & Data Fetching:** Menggunakan **TanStack Query + Zustand** dengan pembagian tanggung jawab yang tegas (TanStack Query untuk cache/invalidation query data, Zustand hanya untuk *ephemeral UI/session state*). SQLite lokal tetap menjadi *source of truth* untuk Mobile. | Final | Project Owner |
| `DEC-027` | `TQ-006` | **Strategi Build & Hosting Web:** Menggunakan **EAS Build Cloud** untuk Mobile (Android & iOS) serta **Cloudflare Pages (Free Tier)** untuk hosting Web pendamping tanpa menggunakan Cloudflare Workers pada kebutuhan awal. | Final | Project Owner |
| `DEC-028` | `TQ-007` | **Monitoring & Observability (Approved with Modification):** Monitoring esensial meliputi **React Error Boundary**, **Structured Local Logger**, **Google Play Vitals** (Android), dan **App Store Connect Crash Reports / Xcode Organizer** (iOS). **Sentry** bersifat opsional selama *development*, namun wajib dievaluasi dan disiapkan sebelum rilis publik dengan *PII scrubber* aktif, *session replay* nonaktif, serta larangan keras mengirim data finansial dan informasi pribadi. | Final | Project Owner |
| `DEC-029` | `TQ-008` | **Format Aset Visual 2.5D Mone & Ikon UI (Approved with Modification):** Menggunakan **WebP** sebagai format aset gambar utama, `expo-image`, dan `lucide-react-native` untuk ikon UI. **Lottie** hanya digunakan secara selektif dan opsional (dilarang di dalam daftar panjang). *Placeholder* diperbolehkan selama *development*, tetapi aset identitas utama **Mone (2.5D Cute Glossy)** wajib tersedia sebelum rilis MVP. | Final | Project Owner |
| `DEC-030` | `TQ-009` | **Initial Git Commit, Archive & Cleanup (Approved with Modification):** Wajib mengikuti urutan: (1) *initial documentation commit* pada `main`, (2) pembuatan branch `archive/legacy-prototype`, (3) verifikasi backup eksternal SHA-256 & perlindungan `.env`, lalu (4) *cleanup* terkendali. Seluruh file legacy harus dipastikan aman dan dapat dipulihkan sebelum penghapusan apa pun dilakukan. | Final | Project Owner |

---

## 2. Status Spesifikasi Teknis & Blueprint (`SPEC-001` – `SPEC-009`)

Keputusan tingkat produk dan arsitektur di Bagian 1 (`DEC-001` s.d. `DEC-030`) kini telah dijabarkan ke dalam dokumen Master Blueprint & Spesifikasi Teknis Stage 5:

| ID | Kategori | Item yang Memerlukan Spesifikasi / Validasi | Terkait Keputusan | Status & Dokumen |
| :--- | :--- | :--- | :--- | :--- |
| `SPEC-001` | Workspace & Audit | Audit menyeluruh codebase eksisting di root serta isi subdirektori `monera/`, rencana backup, prosedur pembersihan menuju *full rebuild*, serta isi `.gitignore` dan struktur repositori awal. | `DEC-007`, `DEC-008`, `DEC-009`, `DEC-030` | **Audited & Prepped** ([WORKSPACE_AUDIT.md](./WORKSPACE_AUDIT.md), [WORKSPACE_PREPARATION.md](./WORKSPACE_PREPARATION.md)) |
| `SPEC-002` | Evaluasi Teknis Stack | Evaluasi versi stabil React Native, Expo SDK 58, Expo Router, TypeScript, dan library lintas-platform (Android, iOS, Web) termasuk kompatibilitas dependency, keamanan, dan target performa. | `DEC-017`, `DEC-018`, `DEC-022`, `DEC-027` | **Specified (Stage 5)** ([SPEC_002_003_ARCHITECTURE_AND_STACK.md](./SPEC_002_003_ARCHITECTURE_AND_STACK.md)) |
| `SPEC-003` | Arsitektur Modular Monolith | Definisi batas modul resmi, kepemilikan data per modul, skema *structured events*, *dependency contracts*, `DatabasePort`, state management (TanStack Query + Zustand), pola orkestrasi lintas modul, dan *fault isolation*. | `DEC-018`, `DEC-023`, `DEC-026` | **Specified (Stage 5)** ([SPEC_002_003_ARCHITECTURE_AND_STACK.md](./SPEC_002_003_ARCHITECTURE_AND_STACK.md)) |
| `SPEC-004` | Local-First & Sync Engine | Arsitektur Mobile (`expo-sqlite` + Drizzle) vs Web (*cloud-first* Supabase), mekanisme `sync_outbox`, `idempotency_key`, resolusi konflik (*append-only* vs LWW master data), dan manajemen versi skema lokal. | `DEC-017`, `DEC-019`, `DEC-023`, `DEC-025` | **Specified (Stage 5)** ([SPEC_004_005_DATA_LEDGER_AND_SYNC.md](./SPEC_004_005_DATA_LEDGER_AND_SYNC.md)) |
| `SPEC-005` | Model Data & Ledger Keuangan | Desain skema PostgreSQL + lokal, model buku besar/transaksi (*immutable/reversal*), representasi moneter integer minor unit (`IDR` dan kesiapan *multi-currency*), parser lokal ID, serta aturan bisnis 6 tipe aset tetap. | `DEC-011`, `DEC-013`, `DEC-020`, `DEC-025` | **Specified (Stage 5)** ([SPEC_004_005_DATA_LEDGER_AND_SYNC.md](./SPEC_004_005_DATA_LEDGER_AND_SYNC.md)) |
| `SPEC-006` | Backend, Auth & RLS | Alur Supabase Auth (termasuk transisi pengguna `local`/guest ke akun cloud), desain *RLS policies* per tabel, aturan Supabase Storage, strategi migrasi database, dan strategi *backup* server. | `DEC-019`, `DEC-020` | **Specified (Stage 5)** ([SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md](./SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md)) |
| `SPEC-007` | Keamanan, Privasi & Portabilitas | Layered Security (`expo-secure-store`, PIN hashing + rate limit, biometrik, `allowBackup="false"`), privacy monitoring & Sentry `beforeSend` rules, format ekspor/impor CSV & JSON, *backup & restore*, serta *account & data deletion*. | `DEC-021`, `DEC-024`, `DEC-028` | **Specified (Stage 5)** ([SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md](./SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md)) |
| `SPEC-008` | Produk & Gamifikasi | PRD rinci 10 modul MVP, alur *skippable guided onboarding*, serta aturan sistem gamifikasi Mone (XP, level, *achievement*, koleksi) yang terverifikasi tidak manipulatif secara finansial. | `DEC-010`, `DEC-011`, `DEC-012`, `DEC-014` | **Specified (Stage 5)** ([SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md](./SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md)) |
| `SPEC-009` | Design System & Aset Mone | Nilai HEX resmi palet *mint/teal* (light & dark mode), token tipografi, spacing, radius, elevasi, standar *accessibility*, serta daftar aset & pipeline **2.5D Cute Glossy** Mone (WebP, `expo-image`, `lucide-react-native`, Lottie selektif). | `DEC-004`, `DEC-005`, `DEC-015`, `DEC-016`, `DEC-029` | **Specified (Stage 5)** ([SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md](./SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md)) |

---

## 2A. Riwayat Klarifikasi Redaksi Keputusan

| Tanggal | ID Keputusan | Perubahan Redaksi | Alasan |
| :--- | :--- | :--- | :--- |
| 2026-11-25 | `DEC-005`, `DEC-015` *(serta turunan `SPEC-009`)* | Koreksi penyebutan gaya visual dari *"3D cute glossy"* menjadi **2.5D Cute Glossy** (*dimensional illustration* lembut, bukan *full 3D character rendering*), sekaligus penegasan batas penerapan pada **Mone Logo**, **Mone Mascot**, dan **Application UI**. | Koreksi arah visual resmi oleh Project Owner tanpa mengubah ID keputusan maupun identitas karakter Mone (lihat [VISUAL_IDENTITY_CORRECTION.md](./VISUAL_IDENTITY_CORRECTION.md)). |

---

## 3. Catatan Observasi Artefak Eksisting di Workspace

Pada inspeksi awal di `c:\Users\Hype\Downloads\monera-v2-reset`, ditemukan kode prototipe `monera` v2.0.0 berbasis React Native, Expo, JavaScript, `AsyncStorage`, dan kerangka klien Supabase, beserta folder duplikat `monera/`.

Sesuai `DEC-007` dan `DEC-008`:
- Kode lama tersebut **bukan fondasi resmi** proyek dan MONERA akan dibangun ulang dari nol menggunakan TypeScript dan Modular Monolith Architecture (`DEC-018`).
- Kode lama hanya boleh dirujuk setelah diaudit, dan tidak ada file atau folder eksisting yang dihapus/diubah hingga audit, backup, dan persetujuan eksplisit diberikan.
