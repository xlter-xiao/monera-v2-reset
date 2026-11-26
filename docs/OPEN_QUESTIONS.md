# MONERA — Open Questions

Dokumen ini mencatat seluruh pertanyaan terbuka tahap awal proyek MONERA. Seluruh **15 pertanyaan (`OQ-001` s.d. `OQ-015`)** telah dijawab dan disetujui oleh **Project Owner** pada **2026-11-25**, sehingga seluruhnya berstatus **RESOLVED**.

Keputusan resmi hasil penyelesaian pertanyaan ini telah dipindahkan dan diberi ID keputusan berurutan di [DECISIONS.md](./DECISIONS.md). Detail spesifikasi dan validasi teknis sebelum implementasi tetap dikelola terpisah agar tidak dianggap otomatis final sebelum dirancang dan disetujui.

---

## Ringkasan Status

| Rentang ID | Kategori | Jumlah | Status |
| :--- | :--- | :---: | :--- |
| `OQ-001` – `OQ-003` | Workspace & Codebase | 3 | **RESOLVED** |
| `OQ-004` – `OQ-008` | Produk & Pengguna | 5 | **RESOLVED** |
| `OQ-009` – `OQ-010` | Branding & Design System | 2 | **RESOLVED** |
| `OQ-011` – `OQ-015` | Technical Architecture | 5 | **RESOLVED** |

---

## A. Workspace & Codebase

### `OQ-001` — Kelanjutan Codebase `monera-v2-reset`
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-007`
- **Pertanyaan:** Apakah proyek MONERA akan melanjutkan codebase React Native + Expo eksisting, merestrukturisasi, atau memulai ulang dari nol?
- **Keputusan Project Owner (APPROVED):**
  - **Full Rebuild:** MONERA akan dibangun ulang dari nol.
  - Codebase React Native + Expo yang ditemukan sebelumnya bukan fondasi implementasi resmi yang wajib dipertahankan.
  - Codebase lama hanya boleh digunakan sebagai referensi **setelah diaudit**.

### `OQ-002` — Folder Duplikat `monera/`
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-008`
- **Pertanyaan:** Bagaimana posisi root workspace dan fungsi subdirektori duplikat `monera/`?
- **Keputusan Project Owner (APPROVED):**
  - Root workspace saat ini (`c:\Users\Hype\Downloads\monera-v2-reset`) tetap menjadi lokasi kerja utama.
  - Folder bersarang `monera/` tidak akan digunakan sebagai root project.
  - **Aturan pengamanan:** Jangan menghapus atau mengarsipkan folder `monera/` sebelum pemeriksaan isi, backup, dan persetujuan eksplisit dari Project Owner.

### `OQ-003` — Version Control (Git)
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-009`
- **Pertanyaan:** Apakah Git akan diinisialisasi di root workspace sebelum perubahan teknis dimulai?
- **Keputusan Project Owner (APPROVED):**
  - Git wajib digunakan sebelum pengembangan aplikasi dimulai.
  - Standar wajib:
    - `main` sebagai branch utama.
    - *Feature branches* untuk pengembangan fitur.
    - Commit yang deskriptif dan terstruktur.
    - `.gitignore` yang aman.
    - Larangan keras memasukkan `.env`, credentials, API keys, atau secrets ke repository.

---

## B. Produk & Pengguna

### `OQ-004` — Target Pengguna Utama
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-010`
- **Pertanyaan:** Siapa target pengguna utama MONERA pada rilis awal?
- **Keputusan Project Owner (APPROVED):**
  - Target awal adalah **pengguna individu di Indonesia**, khususnya mahasiswa, pekerja, dan masyarakat umum yang ingin mengelola keuangan pribadi.
  - Produk harus mudah digunakan oleh pemula, namun tetap mempunyai kedalaman fitur bagi pengguna yang membutuhkan pengelolaan keuangan lebih kompleks.

### `OQ-005` — Daftar Fitur Inti (MVP Scope) & Jenis Aset
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-011`
- **Pertanyaan:** Fitur apa saja yang masuk ke fase MVP dan bagaimana aturan kategori aset?
- **Keputusan Project Owner (APPROVED):**
  - **MVP harus mencakup 10 area:**
    1. Dashboard keuangan.
    2. Asset Studio dan manajemen dompet.
    3. Pencatatan transaksi.
    4. Kategori transaksi.
    5. Budgeting.
    6. Saving Jar.
    7. Debt & Credit.
    8. Kartu Kredit & PayLater.
    9. Payment Scheduling.
    10. Laporan dan analitik keuangan dasar.
  - **Pengembangan bertahap:** **Bisnis & POS** serta **Aset Investasi** tetap menjadi bagian resmi produk dan Asset Studio, tetapi pengembangan fungsional lengkapnya dapat dilakukan secara bertahap setelah fondasi transaksi dan keuangan stabil.
  - **Batasan aset tetap:** Enam jenis aset resmi **tidak boleh berubah**:
    1. Dompet
    2. Bisnis & POS
    3. Kartu Kredit & PayLater
    4. Saving Jar
    5. Utang Piutang
    6. Aset Investasi
  - **Larangan:** Tidak diperbolehkan membuat kategori aset kustom di luar enam jenis tersebut.

### `OQ-006` — Peran Maskot Mone & Gamifikasi
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-012`
- **Pertanyaan:** Sejauh mana maskot Mone dan mekanisme gamifikasi terlibat di dalam produk?
- **Keputusan Project Owner (APPROVED):**
  - Mone adalah maskot interaktif dan pendamping pengalaman pengguna (*UX companion*).
  - Perannya mencakup: *onboarding guide*, *contextual assistant*, *empty states*, *feedback* dan *micro-interactions*, *achievement*, XP dan level, serta koleksi dan elemen gamifikasi lainnya secara bertahap.
  - **Batasan etika produk:** Gamifikasi tidak boleh mendorong pengeluaran yang tidak diperlukan atau memanipulasi perilaku finansial pengguna.

### `OQ-007` — Mata Uang & Bahasa
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-013`
- **Pertanyaan:** Apakah versi awal mendukung satu mata uang/bahasa atau multi-currency/multi-language?
- **Keputusan Project Owner (APPROVED):**
  - Rilis pertama berfokus pada mata uang **IDR** dan **Bahasa Indonesia**.
  - Sistem wajib dirancang agar dapat diperluas (*extensible*) ke *multi-currency* dan *multi-language* tanpa perlu membangun ulang fondasi aplikasi.

### `OQ-008` — Alur Onboarding
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-014`
- **Pertanyaan:** Bagaimana pendekatan onboarding pengguna baru?
- **Keputusan Project Owner (APPROVED):**
  - Menggunakan *guided onboarding* yang dapat dilewati (*skippable*).
  - Alur awal meliputi: pengenalan MONERA dan Mone, pengaturan awal, pembuatan dompet pertama, pengenalan pencatatan transaksi, dan pengenalan fitur utama secara kontekstual.
  - Aplikasi tidak boleh memaksa pengguna menyelesaikan seluruh onboarding sebelum dapat menggunakan aplikasi.

---

## C. Branding & Design System

### `OQ-009` — Ketersediaan & Konsistensi Aset Mone *(Dikoreksi ke 2.5D Cute Glossy)*
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-015` *(Arah visual dikoreksi pada 2026-11-25)*
- **Konteks Pertanyaan Awal:** Bagaimana pengadaan aset *cute glossy* Mone dan aturan konsistensinya? *(Catatan historis: teks pertanyaan awal sempat menyebut "3D cute glossy" dan telah dikoreksi menjadi **2.5D Cute Glossy** sesuai revisi resmi Project Owner.)*
- **Keputusan Project Owner (APPROVED — Setelah Koreksi Visual 2026-11-25):**
  - Aset Mone akan diproduksi khusus untuk MONERA menggunakan pendekatan **2.5D Cute Glossy** (*dimensional illustration* dengan volume, pencahayaan, bayangan lembut, dan *glossy* secukupnya — **bukan** *full 3D character rendering*).
  - Seluruh pose, ekspresi, ilustrasi, dan penggunaan maskot harus mempertahankan identitas karakter yang konsisten: kucing putih, aksen *mint* dan *teal*, membawa koin emas, dengan bentuk *cute*, *rounded*, dan *approachable*.
  - **Pembedaan penerapan:** **Mone Logo** dan **Mone Mascot** menggunakan gaya 2.5D Cute Glossy, sedangkan **Application UI** tidak wajib 2.5D penuh dan tetap mengutamakan tampilan *clean*, ringan, modern, serta penggunaan elemen dimensional secara selektif.

### `OQ-010` — Standar Design System, Palet Warna & Tema
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-016`
- **Pertanyaan:** Bagaimana standar palet warna, tema, dan struktur design system MONERA?
- **Keputusan Project Owner (APPROVED):**
  - Identitas visual utama menggunakan **mint** dan **teal**.
  - MONERA wajib mendukung: *light mode*, *dark mode*, *design tokens* terpusat, *typography system*, *spacing system*, *radius & elevation system*, konsistensi komponen UI, *accessibility*, dan *responsive layout*.
  - **Catatan spesifikasi lanjutan:** Nilai HEX dan spesifikasi detail design system masih harus dirancang dan disetujui melalui dokumen desain tersendiri.

---

## D. Technical Architecture

### `OQ-011` — Platform Target Resmi
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-017`
- **Pertanyaan:** Platform apa saja yang ditargetkan serta urutan prioritasnya?
- **Keputusan Project Owner (APPROVED):**
  - Prioritas platform:
    1. **Android** sebagai platform rilis pertama.
    2. **iOS** sebagai platform berikutnya.
    3. **Web** sebagai platform pendamping.
  - Arsitektur wajib mempertimbangkan kemungkinan pengembangan ketiga platform tersebut sejak awal.

### `OQ-012` — Keputusan Tech Stack & Arsitektur Sistem
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-018`
- **Pertanyaan:** Tech stack dan pola arsitektur apa yang disepakati untuk MONERA?
- **Keputusan Project Owner (APPROVED):**
  - Stack resmi: **React Native**, **Expo**, **TypeScript**, **Expo Router**, **Supabase** (sebagai kandidat backend resmi), dan **Modular Monolith Architecture**.
  - Prinsip arsitektur modular wajib mencakup: *independent modules*, *centralized data ownership*, *hybrid API dan event-based communication*, *structured events*, *dependency contracts*, *orchestrated cross-module workflows*, *fault isolation*, *least-privilege access*, dan *extensibility*.
  - **Gerbang wajib sebelum implementasi:** Menyusun evaluasi teknis terhadap kompatibilitas dependency, keamanan, performa, dan kebutuhan platform.

### `OQ-013` — Model Penyimpanan Data & Autentikasi
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-019`
- **Pertanyaan:** Bagaimana strategi penyimpanan lokal, akun pengguna, dan sinkronisasi cloud?
- **Keputusan Project Owner (APPROVED):**
  - Pendekatan **local-first dengan cloud synchronization opsional**.
  - Karakteristik wajib:
    - Aplikasi tetap dapat digunakan tanpa koneksi internet.
    - Data lokal menjadi bagian penting dari pengalaman pengguna.
    - Akun memungkinkan sinkronisasi lintas perangkat.
    - Perubahan offline harus memiliki mekanisme sinkronisasi yang aman.
    - Konflik data harus ditangani secara eksplisit.
    - Tidak boleh terjadi duplikasi transaksi akibat *retry* atau sinkronisasi berulang.

### `OQ-014` — Backend & Database
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-020`
- **Pertanyaan:** Bagaimana fondasi backend dan database yang digunakan?
- **Keputusan Project Owner (APPROVED):**
  - Menggunakan **Supabase** sebagai fondasi backend yang direncanakan, meliputi: PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS), dan isolasi data per pengguna.
  - **Gerbang wajib sebelum implementasi produksi:** Detail schema, *authentication flows*, *policies*, *migration strategy*, dan *backup strategy* harus dirancang terlebih dahulu.
  - Larangan keras memasukkan credentials atau secrets ke dalam source code.

### `OQ-015` — Keamanan, Privasi & Portabilitas Data
- **Status:** `RESOLVED` → Tercatat sebagai `DEC-021`
- **Pertanyaan:** Apa standar minimum keamanan, privasi, dan portabilitas data finansial pengguna?
- **Keputusan Project Owner (APPROVED):**
  - Privasi data finansial menjadi prioritas utama.
  - MONERA wajib memiliki:
    - PIN protection.
    - Biometric authentication (jika didukung perangkat).
    - Secure local credential storage.
    - Encrypted network communication.
    - Data isolation dan Row Level Security.
    - Validasi input dan proteksi terhadap manipulasi data.
    - CSV dan JSON export.
    - Backup dan restore.
    - Account deletion.
    - Data deletion sesuai permintaan pengguna.
