# MONERA — Technical Stack Validation Report

**Tahap:** Stage 4 — Technical Stack Validation  
**Tanggal Validasi:** 2026-11-25  
**Lokasi Workspace:** `c:\Users\Hype\Downloads\monera-v2-reset`  
**Sifat Pekerjaan:** Validasi Arsitektur & Kesiapan Teknis (Read-Only terhadap kode, konfigurasi, dependency, dan database)  
**Dokumen Rujukan:** [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md), [DECISIONS.md](./DECISIONS.md), [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md), [WORKSPACE_AUDIT.md](./WORKSPACE_AUDIT.md), [WORKSPACE_PREPARATION.md](./WORKSPACE_PREPARATION.md), [VISUAL_IDENTITY_CORRECTION.md](./VISUAL_IDENTITY_CORRECTION.md)

---

## 1. Executive Summary

Dokumen ini memvalidasi kesiapan teknologi, arsitektur, database, keamanan, performa, dan infrastruktur deployment MONERA berdasarkan bukti aktual di workspace serta keputusan resmi (`DEC-001` s.d. `DEC-021`) sebelum penyusunan **Master Blueprint**.

### Klasifikasi Status Teknologi Saat Ini (Pemisahan Tegas)

| Kategori | Cakupan Nyata di Workspace & Dokumen |
| :--- | :--- |
| **Sudah Benar-Benar Ada / Terpasang di Workspace** | Prototipe JavaScript Expo `58.0.26` + React `19.3.0` + React Native `0.88.1` + `expo-router 58.0.32` + `AsyncStorage 2.2.0` + `@supabase/supabase-js 2.119.2` (hanya kerangka client tanpa kredensial), font `Plus Jakarta Sans`, `.gitignore`, dan repository Git lokal (`main` tanpa commit awal). |
| **Baru Direncanakan / Disetujui di Level Arah (`DEC-015`–`DEC-021`)** | *Full rebuild* dari nol dengan TypeScript, *Modular Monolith Architecture*, *local-first + optional cloud sync*, Supabase (PostgreSQL, Auth, Storage, RLS), proteksi PIN & biometrik, *secure local credential storage*, ekspor CSV/JSON, aset **2.5D Cute Glossy** Mone, serta prioritas platform Android → iOS → Web. |
| **Masih Perlu Diputuskan (`PENDING` Keputusan Teknis Detail)** | Target versi Expo SDK stabil untuk *rebuild*, engine database lokal (mis. `expo-sqlite` vs alternatif lain + strategi Web), mekanisme enkripsi data lokal, protokol sinkronisasi & resolusi konflik, library *state management* / *data fetching*, library ikon & animasi 2.5D/UI ringan, tooling testing & CI/CD, layanan monitoring, serta rencana kapasitas disk & backup. |

### Ringkasan Hasil Validasi
- **Arah Stack Inti (`React Native + Expo + TypeScript + Expo Router + Supabase + Modular Monolith`):** Secara konseptual selaras dengan kebutuhan lintas-platform Android → iOS → Web (`DEC-017`, `DEC-018`), **tetapi fondasi teknis di workspace saat ini belum siap dipakai** (`NEEDS REVISION`) karena masih 100% JS, terdapat sisa dependency `@react-navigation/*` v6, belum ada konfigurasi `ios`, dan belum ada pembuktian build/runtime.
- **Database, Keamanan, Sync, & Deployment:** Seluruhnya masih berstatus **`PENDING`** (belum ada skema DB, belum ada proyek Supabase aktif, `AsyncStorage` saat ini tidak aman untuk data finansial/kredensial, serta `eas-cli`, test runner, dan ruang disk yang memadai belum tersedia).
- **Kesimpulan Kesiapan:** MONERA **BELUM SIAP** masuk ke implementasi kode. Penyusunan Master Blueprint harus didahului penyelesaian keputusan teknis terbuka pada Bagian 11.

---

## 2. Existing Technical Foundation

Pemeriksaan langsung terhadap file workspace, `package.json`, `node_modules/*/package.json`, dan runtime lokal mencatat kondisi faktual berikut:

### 2.1 Runtime & Tooling Lokal (Terverifikasi)
- **Node.js:** `v26.11.1`
- **npm:** `11.20.0`
- **Git:** `git version 2.56.0.windows.2` (terinisialisasi pada branch `main`, belum ada commit).
- **EAS CLI (`eas`):** Tidak terpasang di PATH (`NOT_INSTALLED`).
- **Android Debug Bridge (`adb`):** Tidak terdeteksi di PATH (`NOT_IN_PATH`).
- **Kapasitas Disk `C:`:** Hanya **`1.99 GB` tersedia (*free*)** dari `237.49 GB` total (risiko tinggi gagal saat instalasi ulang dependency atau build Android Gradle/SDK).

### 2.2 Dependency Terpasang di Workspace Lama vs Kebutuhan Target

| Paket / Komponen | Kondisi Aktual (`package.json` / `node_modules`) | Catatan Factual |
| :--- | :--- | :--- |
| `expo` / `expo-router` | `58.0.26` / `58.0.32` | Terpasang di root (sedangkan folder duplikat `monera/` masih di `~51.0.0` / `~3.5.0`). |
| `react` / `react-native` | `19.3.0` / `0.88.1` | Terpasang di root. |
| `@react-navigation/native` & `bottom-tabs` | `6.1.18` & `6.6.1` | **Anomali:** `expo-router 58.0.32` tidak mencantumkan `@react-navigation/*` v6 pada dependencies/peerDependencies-nya; ini sisa konfigurasi lama dari `monera/`. |
| `@supabase/supabase-js` | `^2.43.0` (terpasang `2.119.2`) | Hanya diimpor oleh `src/lib/supabaseClient.js`; belum terhubung ke project Supabase (`.env` kosong). |
| `@react-native-async-storage/async-storage` | `2.2.0` | Dipakai untuk seluruh state transaksi & sesi auth (plaintext, non-transactional). |
| `react-native-gesture-handler` / `reanimated` | Terpasang transitif (`True`), tidak dideklarasikan di `package.json` | Terdaftar sebagai `peerDependencies` oleh `expo-router@58.0.32`. |
| `react-dom` / `react-native-web` | Tidak ada di `package.json` | Terdaftar sebagai `peerDependencies` oleh `expo-router@58.0.32`; wajib untuk target Web (`DEC-017`). |
| `typescript` | **Tidak terpasang** (`False`), tanpa `tsconfig.json` | Wajib untuk `DEC-018`. |
| `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-crypto` | **Tidak terpasang** (`False`) | Dibutuhkan untuk *local-first DB*, *secure storage*, PIN/biometrik, dan UUID/kripto (`DEC-019`, `DEC-021`). |
| `jest`, `@testing-library/react-native` | **Tidak terpasang** (`False`), tanpa script `"test"` | Zero automated testing di workspace saat ini. |

---

## 3. Technology Stack Assessment

### 3.1 Frontend Framework (`React Native` + `Expo` + `Expo Router`)
- **Kondisi saat ini:** Sudah terpasang di root (`expo 58.0.26`, `react-native 0.88.1`, `expo-router 58.0.32`) dalam proyek prototipe JS, tetapi `app.json` hanya mencantumkan `platforms: ["android", "web"]` (`ios` tidak ada) dan belum ada verifikasi build Android/iOS/Web yang berjalan.
- **Hasil validasi:** Arah teknologi **sesuai secara arsitektural** (`DEC-017`, `DEC-018`), tetapi konfigurasi dan kesiapan workspace saat ini **NEEDS REVISION**.
- **Alasan teknis:** Expo + Expo Router mendukung satu basis kode untuk Android (prioritas 1), iOS (prioritas 2), dan Web pendamping (prioritas 3). Namun `package.json` saat ini mencampur `@react-navigation/*` v6 yang tidak dibutuhkan `expo-router 58`, belum mendeklarasikan `react-dom` / `react-native-web` untuk Web, dan belum memiliki verifikasi `expo-doctor` ataupun build Android/Web.
- **Risiko atau keterbatasan:** Menggunakan SDK `58` + React `19.3.0` + RN `0.88.1` tanpa validasi kompatibilitas library pihak ketiga (terutama SQLite, secure store, biometrik, dan grafik analitik) berisiko memicu inkonsistensi native module saat rebuild.
- **Rekomendasi:** Saat fase bootstrap bersih (`DEC-007`), lakukan verifikasi versi Expo SDK target dengan `npx expo install --check` / matriks kompatibilitas resmi untuk seluruh library inti, hapus ketergantungan eksplisit `@react-navigation/*` v6 yang usang jika memakai `expo-router`, serta daftarkan `"ios"` pada `app.json`/`app.config.ts`.
- **Status:** **`NEEDS REVISION`**

### 3.2 Bahasa Pemrograman (`TypeScript`)
- **Kondisi saat ini:** Codebase lama 100% JavaScript (`.js`). Paket `typescript` belum terpasang dan `tsconfig.json` belum ada.
- **Hasil validasi:** Belum ada implementasi TypeScript yang dapat divalidasi di workspace.
- **Alasan teknis:** `DEC-018` mewajibkan TypeScript untuk keamanan kontrak modul (*dependency contracts*), skema *structured events*, presisi tipe moneter, dan pemeliharaan jangka panjang *Modular Monolith*.
- **Risiko atau keterbatasan:** Tanpa `strict: true` sejak awal, batas modul dan tipe moneter (`minorUnits` vs nilai tampilan) mudah bocor atau tertukar.
- **Rekomendasi:** Pada bootstrap rebuild, terapkan TypeScript `strict` mode (`strictNullChecks`, `noUncheckedIndexedAccess`), ESLint, dan script `typecheck` di `package.json`.
- **Status:** **`PENDING`** *(keputusan bahasa sudah final di `DEC-018`, namun tooling & konfigurasi belum ada di workspace)*.

### 3.3 Visual Assets & UI Rendering Stack (`2.5D Cute Glossy` + Clean UI)
- **Kondisi saat ini:** Folder `assets/` dan `monera/assets/` **kosong**. `src/components/mone/MoneMascot.js` hanya menggunakan emoji dan `Animated.loop`, serta `app/(tabs)/_layout.js` dan `aset.js` masih menggunakan emoji teks.
- **Hasil validasi:** Arah visual **2.5D Cute Glossy** untuk Mone Logo & Mone Mascot + UI yang *clean*, ringan, dan modern (`DEC-005`, `DEC-015`, `DEC-016`) belum memiliki implementasi aset maupun library ikon/grafik.
- **Alasan teknis:** Pendekatan **2.5D Cute Glossy** jauh lebih ringan dan ramah performa dibandingkan *full 3D rendering* (tidak memerlukan WebGL/Three.js/Filament yang berat di Android kelas menengah-bawah). Aset Mone dapat berupa PNG/WebP resolusi tinggi ber-alpha atau animasi ringan (mis. Lottie/Rive/Reanimated ringan), sementara Application UI tetap memakai komponen RN standar dan ikon vektor ringan.
- **Risiko atau keterbatasan:** Jika aset 2.5D tidak dioptimasi ukuran/resolusinya atau terlalu banyak efek bayangan/blur di daftar panjang, FPS scroll di perangkat Android entry-level dapat turun.
- **Rekomendasi:** Pada `SPEC-009`, tetapkan format aset Mone (WebP/PNG multi-densitas atau Lottie jika beranimasi), pilih library ikon UI standar (mis. `@expo/vector-icons` / `lucide-react-native`), dan pastikan Application UI menghindari blur/shadow berat di dalam `FlatList`/`FlashList`.
- **Status:** **`PENDING`**

### 3.4 Backend-as-a-Service (`Supabase`: PostgreSQL, Auth, Storage, RLS)
- **Kondisi saat ini:** Hanya terdapat `@supabase/supabase-js` di `package.json` dan wrapper minimal `src/lib/supabaseClient.js` dengan `.env` kosong. Belum ada project Supabase aktif, belum ada folder `supabase/`, belum ada migrasi SQL, dan belum ada policy RLS.
- **Hasil validasi:** Dipilih sebagai fondasi backend yang direncanakan (`DEC-020`), **belum dapat dinyatakan tervalidasi secara operasional** karena belum ada skema, alur auth, maupun bukti uji RLS.
- **Alasan teknis:** PostgreSQL + RLS memberikan isolasi data per pengguna di tingkat database, sementara Supabase Auth + Storage memenuhi kebutuhan sinkronisasi akun lintas perangkat dan backup/aset tanpa membangun server backend kustom dari nol.
- **Risiko atau keterbatasan:** Risiko *vendor lock-in* pada fitur spesifik Supabase (Auth/RLS helpers) dan ketergantungan pada konektivitas saat *sync*; namun karena arsitektur bersifat *local-first* (`DEC-019`) dan komunikasi melalui adapter infrastruktur (`DEC-018`), dampak risiko ini dapat dibatasi.
- **Rekomendasi:** Pertahankan Supabase sebagai kandidat resmi, bungkus seluruh pemanggilan Supabase di balik port/adapter infrastruktur (*repository/sync adapter*), dan wajibkan pengujian RLS terisolasi sebelum produksi (`SPEC-006`).
- **Status:** **`PENDING`**

---

## 4. Architecture Validation

### 4.1 Modular Monolith Architecture
- **Kondisi saat ini:** Codebase lama menggunakan struktur datar (`app/`, `src/components/`, `src/lib/`, `src/state/AppContext.js`) di mana seluruh logika domain digabung dalam satu reducer dan satu file state.
- **Hasil validasi:** Struktur eksisting **tidak memenuhi** `DEC-018` (*Modular Monolith Architecture*). Blueprint arsitektur target masih **belum dispesifikasikan** (`SPEC-003`).
- **Alasan teknis:** MONERA memiliki 10+ modul MVP (*Dashboard, Asset Studio, Transactions, Categories, Budgeting, Saving Jar, Debt & Credit, Credit Card & PayLater, Payment Scheduling, Analytics*) ditambah modul bertahap (*Bisnis & POS, Aset Investasi*) dan *Mone Gamification*. Menggabungkannya dalam satu state global menyebabkan *tight coupling* dan kegagalan berantai.
- **Risiko atau keterbatasan:** Jika batas kepemilikan data (*centralized data ownership*) dan kontrak event (*hybrid API + structured events*) tidak didefinisikan tegas di blueprint, modul *Gamification* atau *Analytics* dapat secara tidak sengaja mengotori ledger transaksi inti.
- **Rekomendasi:** Tetapkan struktur modul dengan aturan ketergantungan satu arah:
  - Setiap modul memiliki *public API/service interface* dan kepemilikan tabel/repositori sendiri.
  - Komunikasi tulis/mutasi antar-modul melalui *orchestrated workflows* dan *dependency contracts*, sedangkan reaksi sekunder (seperti update XP/achievement Mone saat transaksi valid tercatat) melalui *structured domain events* yang idempoten.
  - Setiap modul UI dibungkus *Error Boundary* untuk *fault isolation* sehingga error di *Analytics* atau *Gamification* tidak melumpuhkan pencatatan transaksi.
- **Status:** **`NEEDS REVISION`** *(codebase lama)* / **`PENDING`** *(spesifikasi target `SPEC-003`)*

### 4.2 State Management & Data Fetching Strategy
- **Kondisi saat ini:** Mengandalkan `React Context + useReducer` tunggal (`src/state/AppContext.js`) yang memicu re-render luas setiap ada perubahan state dan tidak memiliki caching query async ataupun pemisahan server-sync state vs UI state.
- **Hasil validasi:** Pola eksisting **tidak memadai** untuk aplikasi *local-first* multi-modul dengan 10+ domain.
- **Alasan teknis:** Pada aplikasi *local-first* dengan SQLite lokal + sinkronisasi cloud opsional (`DEC-019`), sumber kebenaran data persisten seharusnya berada di **database lokal** (bukan seluruhnya ditumpuk di memori React Context), sementara state UI/sesi dikelola secara ringan dan data terindeks di-fetch/cache secara reaktif per layar/modul.
- **Risiko atau keterbatasan:** Jika seluruh histori transaksi bertahun-tahun dimuat ke React Context saat startup, konsumsi RAM melonjak dan UI menjadi lambat.
- **Rekomendasi:** Evaluasi dan putuskan pemisahan tiga lapisan state sebelum Master Blueprint:
  1. **Persistent Local Ledger:** Database lokal relasional (query berpaginasi/terfilter).
  2. **Query/Cache & Async Sync State:** Layer query/subscription per modul (mis. TanStack Query atau reactive store berbasis query lokal).
  3. **Ephemeral UI / App Lock State:** Store ringan per fitur/sesi (mis. Zustand atau Context terisolasi per modul).
- **Status:** **`NEEDS REVISION`** *(eksisting)* / **`PENDING`** *(pemilihan library target)*

### 4.3 API Architecture & Integration Strategy
- **Kondisi saat ini:** Hanya terdapat `isSupabaseConfigured` check di `src/lib/supabaseClient.js`; belum ada endpoint/RPC, lapisan sinkronisasi, retry policy, ataupun kontrak API.
- **Hasil validasi:** Strategi integrasi & komunikasi belum terbentuk dan masih **`PENDING`**.
- **Alasan teknis:** Karena pendekatan *local-first + optional cloud sync* (`DEC-019`), klien tidak boleh melakukan pemanggilan CRUD online langsung secara *blocking* di UI. Seluruh mutasi harus masuk ke transaksi lokal + *outbox queue*, lalu disinkronkan secara asinkron ke Supabase (REST/PostgREST atau PostgreSQL RPC untuk operasi atomik multi-tabel / idempoten).
- **Risiko atau keterbatasan:** Memakai REST `INSERT` biasa tanpa *idempotency key* dan RPC atomik berisiko menimbulkan duplikasi transaksi atau saldo parsial saat jaringan putus-nyambung di Android.
- **Rekomendasi:** Rancang *Sync Engine* berbasis *outbox pattern* dengan UUIDv7/UUIDv4 + `idempotency_key` unik di klien dan server, serta kontrak versi API/skema sebelum implementasi.
- **Status:** **`PENDING`**

### 4.4 Multi-Platform Compatibility (Android → iOS → Web)
- **Kondisi saat ini:** `app.json` belum mencantumkan `ios`; `react-dom` dan `react-native-web` belum ada di `package.json`; belum ada abstraksi platform untuk *SecureStore*, *Biometric*, dan *SQLite*.
- **Hasil validasi:** Kesiapan lintas platform saat ini **NEEDS REVISION**.
- **Alasan teknis:** Paket native Expo seperti `expo-secure-store`, `expo-local-authentication`, dan `expo-sqlite` memiliki perilaku berbeda (atau keterbatasan) di platform Web. Tanpa *platform adapter interface* (`DEC-018`), kode domain akan gagal kompilasi/runtime di Web pendamping.
- **Rekomendasi:** Wajibkan pola *Platform Capability Adapter* pada lapisan `infrastructure/` (implementasi native Android/iOS terpisah bersih dari fallback Web yang terdokumentasi batasan keamanannya).
- **Status:** **`NEEDS REVISION`**

---

## 5. Database & Data Integrity Assessment

### 5.1 Local Database Engine (`DEC-019`)
- **Kondisi saat ini:** Menggunakan `AsyncStorage` dengan 1 key JSON tunggal (`monera.appstate.v1`) dan silent catch `.catch(() => {})` (`AppContext.js:151`).
- **Hasil validasi:** Penyimpanan saat ini **NEEDS REVISION (tidak layak pakai)** untuk data finansial. Pemilihan engine pengganti berstatus **`PENDING`**.
- **Alasan teknis:** `AsyncStorage` tidak mendukung transaksi ACID, tidak mendukung relasi antar 6 tipe aset & 10 modul MVP, tidak mendukung indeks/agregasi laporan keuangan, dan memiliki batas ukuran serta risiko korupsi JSON saat aplikasi ditutup paksa saat `setItem`.
- **Risiko atau keterbatasan:** Kehilangan data diam-diam (*silent data loss*) dan performa jatuh drastis ketika transaksi bertambah ribuan baris.
- **Rekomendasi:** Evaluasi `expo-sqlite` (dengan skema relasional + migrasi SQL terstruktur, atau Drizzle ORM di atas `expo-sqlite`) serta verifikasi dukungan Web-nya (mis. `expo-sqlite` Web / WASM OPFS atau strategi penyimpanan Web terpisah) sebelum Master Blueprint (`SPEC-004`).
- **Status:** **`NEEDS REVISION`** *(eksisting)* / **`PENDING`** *(keputusan engine target)*

### 5.2 Cloud Database Strategy & Schema (`DEC-020`)
- **Kondisi saat ini:** Belum ada skema PostgreSQL, migrasi SQL, maupun dokumentasi relasi tabel.
- **Hasil validasi:** **`PENDING`** (`SPEC-005`, `SPEC-006`).
- **Alasan teknis:** Skema harus memodelkan secara tepat 6 jenis aset tetap tanpa kategori kustom (`DEC-011`), memisahkan modul MVP inti dari modul bertahap (*Bisnis & POS*, *Aset Investasi*), menjaga *centralized data ownership*, serta mendukung metadata `user_id`, `sync_version`/`updated_at`, `deleted_at` (soft-delete untuk sinkronisasi/audit), dan `idempotency_key`.
- **Risiko atau keterbatasan:** Perubahan skema tergesa-gesa tanpa strategi migrasi lokal + server akan menyulitkan pengguna offline yang melakukan update versi aplikasi.
- **Rekomendasi:** Desain skema PostgreSQL dan skema lokal secara paralel dengan sistem nomor versi migrasi yang teruji (`SPEC-005`, `SPEC-006`).
- **Status:** **`PENDING`**

### 5.3 Financial Data Integrity, Precision & Audit Trail
- **Kondisi saat ini:** `src/lib/money.js` menyimpan uang sebagai integer *minor unit* (`toMinorUnit`, `addMoney`, `subtractMoney`) dan `AppContext.js` menerapkan pola *immutable reversal* (`REVERSE_TRANSACTION` membuat transaksi pembalik alih-alih menghapus record). Namun `tambah.js` tidak membersihkan format pemisah angka Indonesia (`.` / `,`), dan `AppContext.js` memakai ID `Date.now()`.
- **Hasil validasi:** Prinsip dasar integer minor unit & *reversal* di kode lama **VALIDATED secara konsep**, tetapi implementasinya **NEEDS REVISION** sebelum digunakan pada rebuild.
- **Alasan teknis:**
  - Integer minor unit menghindari error pembulatan IEEE-754 floating-point, tetapi `DEC-013` mensyaratkan kesiapan *multi-currency*: tiap nilai uang harus berpasangan dengan `currency_code` (default `IDR`, `minor_unit_scale` terdefinisi—mis. 0 atau 2 desimal per ISO 4217—agar tidak mengasumsikan `1 unit = 1 unit mata uang lain` secara permanen).
  - JavaScript `Number` aman hingga `Number.MAX_SAFE_INTEGER` ($\approx 9 \times 10^{15}$), cukup untuk rupiah dan pecahan minor standar selama input divalidasi ketat dengan batas maksimum dan integer check.
  - ID transaksi wajib memakai UUIDv4/UUIDv7 (bukan `Date.now()`) untuk mencegah tabrakan lintas perangkat dan mendukung idempotensi (`DEC-019`).
- **Risiko atau keterbatasan:** Input `"50.000"` pada keyboard numerik lokal bisa terbaca sebagai `50` (`Math.round(Number("50.000")) === 50`), yang sangat berbahaya bagi keakuratan pencatatan pengguna Indonesia.
- **Rekomendasi:** Rancang modul `money` TypeScript dengan parsing lokal Indonesia yang aman, validasi batas atas/bawah, penyimpanan eksplisit `currency_code`, dan aturan *immutable ledger + reversal* tanpa hapus-riwayat diam-diam.
- **Status:** **`NEEDS REVISION`** *(konsep inti valid, implementasi wajib diperbaiki)*

---

## 6. Security & Privacy Assessment

### 6.1 Authentication, Authorization & Multi-Device Session (`DEC-019`, `DEC-020`, `DEC-021`)
- **Kondisi saat ini:** Tidak ada layar/alur login, registrasi, PIN, maupun biometrik. `supabaseClient.js` menaruh konfigurasi sesi auth pada `AsyncStorage` plaintext.
- **Hasil validasi:** **`NEEDS REVISION`** *(untuk adapter sesi lama)* dan **`PENDING`** *(untuk keseluruhan sistem Auth & RLS `SPEC-006`, `SPEC-007`)*.
- **Alasan teknis:** `DEC-021` mewajibkan PIN protection, biometric authentication, *secure local credential storage*, dan isolasi data via Supabase RLS. Model *local-first dengan cloud sync opsional* juga menuntut alur migrasi aman ketika pengguna yang awalnya memakai mode lokal (tanpa akun) mendaftar/login ke akun cloud untuk pertama kalinya (*guest-to-user claim/merge*).
- **Risiko atau keterbatasan:** Jika alur *guest-to-cloud merge* tidak dirancang hati-hati, login ke akun yang sudah ada di perangkat baru atau perangkat lama bisa menimpa data lokal atau mencampur data dua akun berbeda di perangkat yang sama.
- **Rekomendasi:**
  - Simpan refresh/session token di `expo-secure-store` (Android Keystore / iOS Keychain) pada mobile, bukan `AsyncStorage`.
  - Terapkan Supabase **Row Level Security (RLS)** aktif (`ENABLE ROW LEVEL SECURITY`) pada **semua** tabel user data dengan kebijakan eksplisit `auth.uid() = user_id` (`SELECT/INSERT/UPDATE/DELETE`), serta ikat setiap data lokal dengan `owner_scope_id` agar data antar-akun di satu perangkat tidak bercampur.
  - Rancang spesifikasi lengkap PIN hashing (salt + KDF seperti PBKDF2/Argon2 atau verifier aman di SecureStore), *rate limiting / lockout* percobaan PIN, serta biometrik sebagai pembuka kunci sesi lokal.
- **Status:** **`NEEDS REVISION`** *(konfigurasi sesi lama)* / **`PENDING`** *(desain Auth, RLS, PIN/Biometric)*

### 6.2 Application Security, Secrets & Data Portability (`DEC-009`, `DEC-021`)
- **Kondisi saat ini:**
  - `.env` berada di root dan dikecualikan oleh `.gitignore` (`git check-ignore` tervalidasi). Nilai env saat ini masih kosong; hasil pemindaian menemukan **0 hardcoded secrets** di kode lama.
  - Belum ada fitur ekspor CSV/JSON, *backup & restore*, *account deletion*, maupun *data deletion*.
- **Hasil validasi:** Perlindungan `.env` dalam Git **VALIDATED**; kapabilitas keamanan aplikasi & portabilitas data masih **`PENDING`**.
- **Alasan teknis:** Data keuangan pribadi sangat sensitif. Selain RLS & TLS (HTTPS), aplikasi harus memvalidasi seluruh input di klien **dan** di database (constraints/triggers/RPC), membersihkan metadata sensitif dari log error, serta menyediakan ekspor CSV/JSON dan penghapusan akun+data permanen yang juga membersihkan penyimpanan lokal & Supabase Storage/DB.
- **Risiko atau keterbatasan:** Pada platform Web pendamping (`DEC-017`), penyimpanan lokal browser (`localStorage`/`IndexedDB`) tidak memiliki jaminan hardware Keystore seperti Android/iOS; hal ini harus menjadi catatan risiko keamanan tersendiri di spesifikasi Web (`SPEC-007`).
- **Rekomendasi:** Dokumentasikan batasan keamanan khusus Web vs Mobile di `SPEC-007`, rancang skema versi file backup/restore JSON agar kompatibel lintas versi app, dan pastikan alur *account deletion* menghapus data di PostgreSQL, Storage, Auth, serta wipe lokal terverifikasi.
- **Status:** **`VALIDATED`** *(perlindungan `.env` di `.gitignore`)* / **`PENDING`** *(keamanan runtime & portabilitas data)*

---

## 7. Performance & Scalability Assessment

- **Kondisi saat ini:** UI prototipe menggunakan `ScrollView` + `.map()` di `Dashboard`, `FlatList` sederhana di `Transaksi` & `Aset`, dan menyimpan seluruh transaksi dalam 1 key `AsyncStorage`. Belum ada benchmark performa, *memoization* terukur, ataupun strategi paginasi.
- **Hasil validasi:** **`NEEDS REVISION`** *(pola penyimpanan & list lama)* / **`PENDING`** *(target performa & benchmark)*
- **Alasan teknis:**
  - Di Android kelas menengah-bawah (target utama pengguna Indonesia `DEC-010`, `DEC-017`), memuat ribuan transaksi ke memori sekaligus dan merender list besar tanpa virtualisasi optimal akan menyebabkan *frame drop* dan OOM.
  - Penggunaan animasi dan aset **2.5D Cute Glossy** (`DEC-005`, `DEC-015`) harus dibatasi pada elemen ilustrasi/maskot yang relevan, sementara Application UI tetap ringan (*clean*, tanpa overdraw berlapis).
  - Query agregasi laporan keuangan dan saldo sebaiknya dihitung/diindeks di SQLite lokal (atau *materialized summary* yang terverifikasi dengan ledger) daripada iterasi array penuh di setiap render UI.
- **Risiko atau keterbatasan:** Belum ada perangkat uji Android fisik/emulator yang terhubung atau terukur (`adb` tidak ada di PATH).
- **Rekomendasi:** Tetapkan budget performa di Master Blueprint (mis. startup cold start, pagination/infinite scroll untuk riwayat transaksi, virtualized list seperti `FlashList` atau `FlatList` teroptimasi, indeks SQLite pada `(wallet_id, occurred_at, deleted_at)`, serta aturan optimasi ukuran aset 2.5D).
- **Status:** **`PENDING`**

---

## 8. Deployment & Infrastructure Assessment

- **Kondisi saat ini:**
  - Belum ada `eas.json`, belum ada konfigurasi pipeline CI/CD (GitHub Actions atau lainnya), `eas-cli` belum terpasang, `adb` tidak ditemukan di PATH, dan belum ada keystore rilis Android (`.jks`) maupun project Supabase aktif.
  - Kapasitas disk `C:` tersisa **`1.99 GB`**.
  - Version control Git baru diinisialisasi secara lokal (`main`, belum ada remote repository).
- **Hasil validasi:** Infrastruktur deployment, environment management, backup cloud, dan monitoring seluruhnya masih **`PENDING`** (dengan kendala kapasitas disk yang membutuhkan perhatian segera).
- **Alasan teknis:**
  - Untuk Android (rilis pertama) dan iOS (berikutnya), Expo Application Services (EAS Build / EAS Update) atau build lokal Android Studio membutuhkan konfigurasi profil (`development`, `preview`, `production`), manajemen secrets build di luar Git, serta pemisahan environment Supabase (`dev` vs `prod`).
  - Build Android lokal (Android SDK + Gradle cache) maupun `node_modules` baru membutuhkan ruang disk yang jauh lebih besar dari `1.99 GB`.
- **Risiko atau keterbatasan:**
  1. Ruang disk `1.99 GB` hampir pasti gagal jika menjalankan build Android lokal atau menyimpan banyak cache dependency.
  2. Belum ada strategi *crash reporting* / monitoring error yang menjaga privasi (tidak membocorkan nominal/deskripsi transaksi pengguna ke log pihak ketiga).
- **Rekomendasi:**
  - Kosongkan atau alokasikan ruang disk yang cukup (atau gunakan EAS Cloud Build agar beban build Android/iOS tidak memakan disk lokal) sebelum tahap instalasi & build.
  - Tetapkan pemisahan environment (`development`, `staging/preview`, `production`), strategi backup otomatis database Supabase, serta aturan *privacy-safe telemetry/error logging* (PII & data finansial wajib di-scrub).
- **Status:** **`PENDING`**

---

## 9. Technical Risks and Limitations

| ID Risiko | Area | Deskripsi Risiko / Keterbatasan | Dampak | Status Mitigasi |
| :--- | :--- | :--- | :---: | :--- |
| `TECH-RISK-01` | Disk & Build | Sisa ruang disk `C:` hanya `1.99 GB`; berisiko menggagalkan `npm install` bersih atau build Android | Tinggi | Belum dimitigasi |
| `TECH-RISK-02` | Dependency Matrix | Workspace lama mencampur Expo 58 + React 19.3 + `@react-navigation/*` v6 tanpa TS, SQLite, SecureStore, Biometrics, atau Web deps | Tinggi | Teridentifikasi; wajib validasi di bootstrap |
| `TECH-RISK-03` | Storage & Integritas | `AsyncStorage` JSON tunggal dengan silent catch & `Date.now()` ID berisiko kehilangan data dan duplikasi saat sync | Kritis | Akan diganti total saat rebuild (`DEC-007`) |
| `TECH-RISK-04` | Input Moneter Lokal | Parsing angka tanpa pemisah ribuan lokal Indonesia (`.` / `,`) dapat menghasilkan nominal salah secara diam-diam | Tinggi | Wajib ditangani di `money` spec (`SPEC-005`) |
| `TECH-RISK-05` | Multi-User Local Isolation | Login dengan akun berbeda atau transisi *guest → cloud* di satu perangkat berisiko mencampur/menimpa data lokal bila tanpa *namespace* pemilik | Tinggi | Wajib dirancang di `SPEC-006` |
| `TECH-RISK-06` | Web Security Parity | Target Web pendamping tidak memiliki Keystore/Keychain hardware seperti Android/iOS untuk token & PIN lokal | Sedang | Wajib ada batasan keamanan Web di `SPEC-007` |
| `TECH-RISK-07` | Offline Sync Conflict | Perubahan di 2 perangkat secara offline pada dompet/budget/jadwal yang sama memerlukan aturan resolusi konflik & idempotensi per entitas | Tinggi | Wajib dirancang di `SPEC-004` |
| `TECH-RISK-08` | Zero Testing & Tooling | Tidak ada test runner, linter, atau typecheck; logika finansial rentan regresi | Tinggi | Wajib masuk fondasi bootstrap rebuild |

---

## 10. Recommendations

Urutan rekomendasi teknis yang konkret sebelum menyusun Master Blueprint dan memulai bootstrap:

1. **Tetapkan Keputusan Teknis Terbuka (Bagian 11) Sebelum Bootstrap:** Jangan menginstal dependency apa pun sebelum versi Expo SDK target, local DB engine, state/query stack, dan strategi enkripsi lokal diputuskan bersama Project Owner.
2. **Gunakan Standar Versi Dependency Terverifikasi Expo:** Saat bootstrap rebuild dari nol, seluruh paket Expo dan React Native wajib diinstal melalui `npx expo install` agar cocok dengan SDK target (tanpa sisa `@react-navigation/*` v6 yang konflik, dan wajib menyertakan dependensi Web jika Web diaktifkan sejak awal).
3. **Pisahkan Lapisan Fondasi Keuangan (`core/money` & `ledger`):** Bangun modul moneter berbasis integer minor unit + `currency_code` + parser input lokal Indonesia + *immutable ledger & reversal* + UUIDv4/v7, dilindungi unit test sebelum modul fitur dibangun.
4. **Siapkan Platform Adapters:** Bungkus *local DB*, *secure credential storage*, *biometrics*, dan *Supabase client* di belakang kontrak antarmuka pada `src/infrastructure/` agar kompatibel Android, iOS, dan Web serta tetap mengikuti prinsip *Modular Monolith* (`DEC-018`).
5. **Atasi Keterbatasan Disk Lokal Sebelum Tahap Implementasi:** Evaluasi pembersihan disk lokal atau penggunaan EAS Cloud Build sebelum melakukan instalasi dependency bersih dan pengarsipan kode lama.

---

## 11. Unresolved Technical Questions (Memerlukan Keputusan / Spesifikasi Sebelum Blueprint Final)

Pertanyaan teknis berikut belum diputuskan di `DECISIONS.md` (`SPEC-002`–`SPEC-009`) dan **tidak dikarang** pada laporan ini:

1. **`TQ-001` — Target Versi Expo SDK untuk Rebuild:** Apakah rebuild bersih akan memakai **Expo SDK 58** (mengikuti versi yang terpasang di `package.json` root setelah verifikasi kompatibilitas semua library inti) atau memilih versi LTS/SDK stabil lain?
2. **`TQ-002` — Local Database Engine (Android, iOS, Web):** Engine penyimpanan lokal apa yang disepakati untuk menggantikan `AsyncStorage`? (Kandidat untuk dievaluasi: `expo-sqlite` murni, Drizzle ORM + `expo-sqlite`, atau alternatif sinkronisasi lokal lain, beserta strategi fallback/kompatibilitas di Web).
3. **`TQ-003` — Enkripsi Database Lokal:** Apakah data transaksi lokal cukup dilindungi oleh enkripsi OS perangkat + PIN/biometrik aplikasi + *SecureStore* untuk kredensial, atau membutuhkan enkripsi tingkat database (mis. SQLCipher) untuk data keuangan di perangkat?
4. **`TQ-004` — Protokol Sinkronisasi & Resolusi Konflik:** Bagaimana aturan resolusi konflik untuk tiap jenis entitas (*append-only* untuk transaksi vs *last-write-wins / field-merge / user-prompt* untuk saldo awal dompet, budget, dan jadwal tagihan), serta strategi migrasi data lokal saat pengguna pertama kali menghubungkan akun?
5. **`TQ-005` — State Management & Query Library:** Library apa yang dipilih untuk lapisan query/cache dan state UI per modul di atas DB lokal (mis. TanStack Query + Zustand, atau React Context terisolasi per modul)?
6. **`TQ-006` — Strategi Build & Hosting Web:** Apakah build mobile akan memakai **EAS Build** (cloud) atau build Android lokal (membutuhkan Android SDK + ruang disk tambahan), dan platform apa yang direncanakan untuk hosting **Web pendamping** (mis. Vercel, Cloudflare Pages, Netlify, atau EAS Hosting)?
7. **`TQ-007` — Privacy-Safe Monitoring & Analytics:** Apakah aplikasi menggunakan error monitoring (mis. Sentry dengan PII scrubbing) atau log lokal saja pada rilis awal?
8. **`TQ-008` — Pipeline Aset 2.5D Cute Glossy & Ikon UI:** Format apa yang dipilih untuk aset Mone (*high-res WebP/PNG*, *Lottie*, atau *Rive*) dan library ikon UI mana yang distandarisasi?
9. **`TQ-009` — Initial Commit & Pembersihan Legacy Workspace:** Kapan *initial commit* pada branch `main` dilakukan dan apakah kode prototipe lama serta folder `monera/` dipindahkan dari root sebelum atau sesudah bootstrap baru?

---

## 12. Validation Results & Readiness Status

### 12.1 Matriks Status Validasi Per Komponen

| Komponen / Area | Status Validasi | Keterangan Singkat |
| :--- | :---: | :--- |
| **Git & `.gitignore` Foundation** | **VALIDATED** | `.gitignore` teruji mencegah pelacakan `.env` dan `node_modules/`; `git init -b main` aktif tanpa secret di riwayat. |
| **Prinsip Moneter & Audit Trail (Konsep di `money.js` & `AppContext.js`)** | **NEEDS REVISION** | Konsep integer minor unit & *immutable reversal* valid, tetapi implementasi lama wajib ditulis ulang ke TS dengan `currency_code`, UUID, parser lokal, dan DB transaksional. |
| **Frontend Stack di Workspace (`RN + Expo + Router`)** | **NEEDS REVISION** | Arah stack resmi valid secara arsitektural, namun workspace saat ini masih JS, tanpa TS, ada sisa `@react-navigation/*` v6, `ios` belum di `app.json`, dan deps Web belum lengkap. |
| **TypeScript Readiness** | **PENDING** | `typescript` & `tsconfig.json` belum terpasang di workspace. |
| **Modular Monolith Architecture** | **PENDING** | Kode lama masih monolith datar; batas modul, kontrak, dan event bus (`SPEC-003`) belum dirancang. |
| **State Management & Data Fetching** | **NEEDS REVISION** | `AppContext.js` tunggal tidak layak; penggantinya di arsitektur baru masih `PENDING`. |
| **Local-First DB & Sync Engine** | **PENDING** | `AsyncStorage` lama ditolak (`NEEDS REVISION`); engine SQLite/lokal & sync protocol (`SPEC-004`) belum diputuskan. |
| **Backend & Database (Supabase + RLS)** | **PENDING** | Baru direncanakan (`DEC-020`); belum ada project aktif, schema, migrasi, maupun bukti uji RLS. |
| **Auth, PIN, Biometrics & App Security** | **PENDING** | Wrapper lama memakai `AsyncStorage` plaintext (`NEEDS REVISION`); `SecureStore`, biometrik, dan alur Auth/RLS (`SPEC-006`, `SPEC-007`) belum dirancang. |
| **Data Portability (CSV/JSON, Backup/Restore, Delete)** | **PENDING** | Belum ada implementasi maupun spesifikasi format (`SPEC-007`). |
| **Design System & Aset 2.5D Cute Glossy Mone** | **PENDING** | Arah visual resmi sudah ditetapkan (`2.5D Cute Glossy`), tetapi `assets/` kosong dan design tokens resmi (`SPEC-009`) belum dibuat. |
| **Testing Infrastructure** | **NEEDS REVISION** | Tidak ada test runner (`jest`/RTNL) maupun test suite sama sekali. |
| **Deployment, Hosting, CI/CD & Monitoring** | **PENDING** | Belum ada `eas.json`, CI/CD, monitoring, dan ruang disk `C:` tersisa `1.99 GB`. |

### 12.2 Kesiapan Menuju Tahap Berikutnya (Roadmap Readiness)

| Gerbang Roadmap | Status Saat Ini | Syarat Lanjut |
| :--- | :---: | :--- |
| **Stage 4 — Technical Stack Validation** | **SELESAI** | Laporan validasi tersusun di dokumen ini. |
| **Menjawab Unresolved Technical Questions (`TQ-001`–`TQ-009`)** | **BERIKUTNYA** | Keputusan Project Owner atas pertanyaan teknis Bagian 11 (termasuk keputusan `initial commit` & pembersihan legacy workspace). |
| **Stage 5 — Master Blueprint & Technical Specifications (`SPEC-002`–`SPEC-009`)** | **MENUNGGU** | Menyusun blueprint *Modular Monolith*, skema DB + RLS, protokol *local-first sync*, spesifikasi keamanan, PRD MVP, dan Design System (*2.5D Cute Glossy* Mone + clean UI). |
| **Implementasi / Bootstrap Rebuild** | **BELUM DIIZINKAN** | Hanya dimulai setelah Master Blueprint disetujui dan pembersihan workspace disahkan. |
