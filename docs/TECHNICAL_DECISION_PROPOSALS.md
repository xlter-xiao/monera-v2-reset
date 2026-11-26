# MONERA — Technical Decision Proposals (Stage 4.1)

**Tahap:** Stage 4.1 — Technical Decision Resolution  
**Tanggal Penyusunan:** 2026-11-25  
**Status Dokumen:** **PROPOSED** *(Seluruh rekomendasi menunggu persetujuan Project Owner — belum berstatus FINAL)*  
**Dokumen Rujukan:** [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md), [DECISIONS.md](./DECISIONS.md), [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md), [VISUAL_IDENTITY_CORRECTION.md](./VISUAL_IDENTITY_CORRECTION.md), [TECHNICAL_STACK_VALIDATION.md](./TECHNICAL_STACK_VALIDATION.md)

---

## 1. Executive Summary

Dokumen ini menganalisis dan mengusulkan solusi teknis untuk **9 pertanyaan teknis terbuka (`TQ-001` s.d. `TQ-009`)** yang diidentifikasi pada Stage 4 ([TECHNICAL_STACK_VALIDATION.md](./TECHNICAL_STACK_VALIDATION.md)).

Seluruh usulan disusun dengan berpegang teguh pada ketetapan resmi (`DEC-001`–`DEC-021`):
- **Full Rebuild** dari nol dengan **React Native + Expo + TypeScript + Expo Router + Supabase + Modular Monolith** (`DEC-007`, `DEC-018`).
- Prioritas platform **Android → iOS → Web** (`DEC-017`).
- Penyimpanan **local-first dengan cloud synchronization opsional**, anti-duplikasi transaksi, proteksi PIN/biometrik, isolasi data + RLS, serta ekspor CSV/JSON (`DEC-019`, `DEC-020`, `DEC-021`).
- Arah visual resmi **2.5D Cute Glossy** (bukan *full 3D rendering*) untuk **Mone Logo & Mone Mascot**, serta **Application UI** yang *clean*, ringan, modern, dan responsif (`DEC-005`, `DEC-015`, `DEC-016`).

**Catatan Tata Kelola:** Tidak ada rekomendasi dalam dokumen ini yang dianggap final sebelum disetujui secara eksplisit oleh Project Owner.

---

## 2. Technical Decision Principles

Setiap opsi teknologi dan arsitektur dievaluasi berdasarkan 6 prinsip berikut:

1. **Financial Integrity First:** Data uang dan ledger transaksi harus atomik, tahan *crash*, bebas error *floating-point*, dan kebal duplikasi saat *retry* atau *offline sync*.
2. **Local-First & Offline Resilience:** Operasi harian pengguna (catat transaksi, lihat saldo, cek anggaran) tidak boleh bergantung pada koneksi internet.
3. **Privacy & Least-Privilege by Design:** Kredensial/token/PIN wajib berada di *secure hardware storage*; data cloud terisolasi lewat PostgreSQL RLS; log/monitoring dilarang membocorkan data finansial.
4. **Modular Monolith Discipline:** Infrastruktur (*SQLite, SecureStore, Supabase, Sync*) dibungkus di balik *adapter interfaces* agar domain bisnis tidak terikat langsung pada satu vendor atau satu platform.
5. **Cross-Platform Pragmatism (Android → iOS → Web):** Memilih solusi yang matang di Android/iOS tanpa memblokir Web pendamping, dengan mendokumentasikan perbedaan kapabilitas secara jujur.
6. **Maintainability & Cost Realism:** Mengutamakan teknologi stabil, ekosistem aktif, kurva perawatan rendah, dan biaya operasional awal minimal (*lean*).

---

## 3. Analisis `TQ-001` sampai `TQ-009`

### `TQ-001` — Target Expo SDK untuk Rebuild

1. **Rumusan Masalah:** Versi Expo SDK, React Native, dan React mana yang harus dijadikan baseline pada *full rebuild* agar stabil untuk Android, iOS, Web, dan seluruh library inti?
2. **Kondisi & Kebutuhan MONERA:** `package.json` root prototipe lama mencantumkan `expo ^58.0.26`, `react 19.3.0`, `react-native 0.88.1`, dan `expo-router ~58.0.32`, namun tercampur sisa `@react-navigation/* ^6.1.0` serta belum memiliki `typescript`, `react-dom`, `react-native-web`, `expo-sqlite`, maupun `expo-secure-store`.
3. **Alternatif Realistis:**
   - **Opsi A:** Bootstrap bersih pada **Expo SDK 58** menggunakan `npx expo install` (menghapus sisa `@react-navigation/*` v6, menambah dependensi TS & Web resmi).
   - **Opsi B:** Menggunakan versi SDK stabil satu generasi sebelumnya (mis. SDK 54/55) apabila ditemukan bug kompatibilitas native module pada SDK 58.
   - **Opsi C:** Bare React Native CLI tanpa Expo *(ditolak — bertentangan dengan `DEC-018`)*.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Mendapat dukungan React 19, RN terbaru, `expo-sqlite` modern, serta umur dukungan lebih panjang; kekurangannya menuntut uji kompatibilitas seluruh library pihak ketiga sebelum coding.
   - *Opsi B:* Lebih teruji pada library pihak ketiga lama, tetapi lebih cepat mencapai *end-of-support* di Google Play/App Store target SDK policy.
5. **Kompatibilitas Android, iOS, Web:** Opsi A dan B mendukung ketiganya; Opsi A perlu verifikasi eksplisit `react-dom` + `react-native-web` + `expo-router 58`.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** SDK terbaru umumnya membawa perbaikan performa Hermes/New Architecture dan patch keamanan; nol biaya lisensi; mengurangi frekuensi upgrade paksa di tahun pertama.
7. **Risiko Implementasi & Ketergantungan:** Jika ada library grafik atau enkripsi lokal yang belum mendukung React 19 / RN 0.88, bootstrap bisa terhambat.
8. **Rekomendasi Utama:** **Opsi A — Bootstrap bersih pada Expo SDK 58 via `npx expo install` + verifikasi `npx expo-doctor`** terhadap seluruh paket terpilih (`expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `lucide-react-native`, `@supabase/supabase-js`).
9. **Alternatif Cadangan:** Jika hasil uji `expo-doctor` / compatibility matrix menunjukkan *blocker* pada salah satu library wajib, turunkan ke rilis SDK stabil terdekat yang seluruh library intinya teruji 100% kompatibel.

---

### `TQ-002` — Local-First Database Engine & Kompatibilitas Android, iOS, Web

1. **Rumusan Masalah:** Engine database lokal apa yang menggantikan `AsyncStorage` untuk menampung ledger transaksi, 6 tipe aset tetap, anggaran, jadwal tagihan, dan *outbox sync queue*?
2. **Kondisi & Kebutuhan MONERA:** Wajib offline-first (`DEC-019`), relasional, ACID, cepat untuk agregasi laporan keuangan (`DEC-011`), dan berjalan pada Android, iOS, serta Web (`DEC-017`).
3. **Alternatif Realistis:**
   - **Opsi A:** **`expo-sqlite` + Drizzle ORM (atau SQL migration/query layer tipis)** di balik *Repository Adapter*, dengan adapter Web memakai `expo-sqlite` Web (WASM/OPFS) atau IndexedDB fallback.
   - **Opsi B:** **WatermelonDB** (SQLite + JSI reactive observables).
   - **Opsi C:** **PowerSync** (SQLite + sync engine terkelola untuk Supabase).
   - **Opsi D:** `AsyncStorage` / `MMKV` *(tidak cocok — key-value non-relasional, tidak ACID multi-tabel)*.
4. **Kelebihan & Kekurangan:**
   - *Opsi A (`expo-sqlite` + Drizzle/SQL):* First-party Expo, transaksi SQLite ACID penuh, query agregasi (`SUM`, `GROUP BY`) sangat cepat, tanpa vendor sync berbayar, bundle ringan. Kekurangannya: perlu menulis *sync outbox* sendiri dan Web WASM membutuhkan header COOP/COEP (atau adapter IndexedDB).
   - *Opsi B (WatermelonDB):* Bagus untuk lazy-loading, tetapi setup JSI/decorators lebih berat, integrasi Expo CNG + Web kurang mulus dibanding `expo-sqlite`.
   - *Opsi C (PowerSync):* Mengurangi kode sync manual, tetapi menambah ketergantungan layanan/server PowerSync dan biaya langganan saat skala pengguna tumbuh.
5. **Kompatibilitas Android, iOS, Web:** `expo-sqlite` resmi mendukung Android & iOS native serta menyediakan dukungan Web eksperimental/WASM. Dengan pola *Repository Interface* (`DEC-018`), Web dapat memakai fallback adapter IndexedDB jika hosting tidak mengaktifkan COOP/COEP.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Query SQL terindeks sangat cepat untuk ribuan transaksi di Android entry-level; biaya nol; maintenance rendah karena SQL standar + migrasi terversi.
7. **Risiko Implementasi & Ketergantungan:** Skema migrasi SQLite lokal harus diuji ketat agar update versi app tidak merusak data offline pengguna.
8. **Rekomendasi Utama:** **Opsi A — `expo-sqlite` + Drizzle ORM (dengan skema SQL terversi & Repository Pattern)**. Alasan: integrasi native Expo terbaik, ACID untuk integritas ledger keuangan, biaya server Rp0 untuk lokal DB, serta mudah diuji dengan unit test.
9. **Alternatif Cadangan:** Jika Drizzle ORM mengalami kendala kompatibilitas di target runtime, gunakan **`expo-sqlite` langsung dengan SQL migration runner ringan + typed query helpers**; dan untuk Web jika OPFS bermasalah, gunakan **IndexedDB adapter** di balik interface repository yang sama.

---

### `TQ-003` — Kebutuhan Enkripsi Database Lokal

1. **Rumusan Masalah:** Sejauh mana data lokal MONERA harus dienkripsi (*at-rest*) di perangkat pengguna?
2. **Kondisi & Kebutuhan MONERA:** `DEC-021` menempatkan privasi data finansial sebagai prioritas utama, mewajibkan PIN protection, biometrik, dan *secure local credential storage*.
3. **Alternatif Realistis:**
   - **Opsi A (Layered Security):** Kredensial, session token, PIN hash/salt, dan secret disimpan di **`expo-secure-store`** (hardware-backed Android Keystore / iOS Keychain); data transaksi SQLite dilindungi oleh enkripsi OS perangkat (standar Android 10+ & iOS), isolasi `owner_scope_id`, dan PIN/biometric gate di aplikasi.
   - **Opsi B (SQLCipher Full DB Encryption):** Enkripsi file `.db` SQLite dengan kunci yang disimpan di `expo-secure-store`.
   - **Opsi C (Plaintext tanpa SecureStore):** *(Ditolak — melanggar `DEC-021`)*.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Andal lintas Android/iOS/Web, nol risiko kegagalan buka DB akibat perubahan key/OS backup, performa SQLite maksimal, memenuhi *secure local credential storage* secara penuh. Kekurangannya: pada perangkat Android sangat tua/rooted tanpa enkripsi OS, file `.db` dapat dibaca oleh pihak berhak akses root.
   - *Opsi B:* Perlindungan file `.db` tertinggi di perangkat rooted; namun key-loss saat restore backup OS menyebabkan DB tidak dapat dibuka permanen, konfigurasi native build lebih kompleks, dan Web tidak memiliki SQLCipher yang setara.
5. **Kompatibilitas Android, iOS, Web:** `expo-secure-store` kompatibel penuh Android & iOS; pada Web tidak ada hardware Keystore sehingga memerlukan strategi sesi browser yang aman (tidak menyimpan PIN/secret jangka panjang di `localStorage`).
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Opsi A memiliki overhead performa nyaris nol dan biaya nol; Opsi B menambah overhead CPU enkripsi pada setiap query dan risiko dukungan maintenance.
7. **Risiko Implementasi & Ketergantungan:** Jika memakai Android Auto Backup (`allowBackup: true`), file `.db` atau preferensi bisa terbackup tanpa kontrol; oleh karena itu `allowBackup` harus diatur secara sadar pada konfigurasi native.
8. **Rekomendasi Utama:** **Opsi A — `expo-secure-store` wajib untuk seluruh token, kredensial, dan PIN verifier + OS encryption + PIN/Biometric App Lock + `allowBackup` terkontrol**, sambil menyiapkan arsitektur DB yang kompatibel jika **Opsi B (SQLCipher)** diaktifkan di rilis keamanan lanjutan.
9. **Alternatif Cadangan:** Mengaktifkan **SQLCipher** khusus pada build Android & iOS (via Expo Dev Client / EAS Build) apabila uji kompatibilitas di SDK 58 terbukti stabil dan strategi *key recovery* sudah disepakati.

---

### `TQ-004` — Strategi Sinkronisasi & Resolusi Konflik

1. **Rumusan Masalah:** Bagaimana mekanisme sinkronisasi *local-first + optional cloud sync* agar tidak pernah terjadi duplikasi transaksi dan konflik data antar-perangkat tertangani secara eksplisit?
2. **Kondisi & Kebutuhan MONERA:** `DEC-019` mewajibkan aplikasi berjalan offline penuh, sinkronisasi lintas perangkat saat login, penanganan konflik eksplisit, dan **nol duplikasi transaksi** akibat *retry* atau sync berulang.
3. **Alternatif Realistis:**
   - **Opsi A (Outbox Queue + Idempotent Ledger + Per-Entity Policy):**
     - Seluruh entitas memakai **UUIDv4/UUIDv7** yang dibuat di klien.
     - **Transaksi Keuangan:** Bersifat *immutable / append-only* (pembatalan memakai *reversal record*, bukan edit/hapus keras). Setiap mutasi membawa `idempotency_key` unik yang dijamin oleh `UNIQUE(user_id, idempotency_key)` di PostgreSQL.
     - **Master & Konfigurasi (Dompet, Kategori, Budget, Saving Jar, Jadwal):** Menggunakan *version counter / monotonic server timestamp* (`sync_version`, `updated_at`) dengan resolusi konflik **Last-Write-Wins (LWW) per record** dan pencatatan konflik pada log diagnostik/UI bila terjadi benturan krusial.
     - **Transisi Guest → Cloud:** Data lokal awal ditandai `owner_scope_id = 'local'` dan diklaim/digabungkan saat akun terhubung.
   - **Opsi B (CRDT Full State Merge):** Kompleksitas tinggi, ukuran payload besar, sulit diaudit untuk saldo & aturan akuntansi.
   - **Opsi C (Full Overwrite Client-Wins / Server-Wins):** Berbahaya, berpotensi menghapus transaksi offline dari perangkat lain.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Deterministik, mudah diaudit, menjamin nol duplikasi transaksi, dan ukuran sync payload kecil (delta-based). Kekurangannya: perlu desain skema `sync_outbox` dan PostgreSQL RPC yang rapi di `SPEC-004`.
5. **Kompatibilitas Android, iOS, Web:** Protokol berbasis JSON/HTTPS + PostgreSQL RPC identik di ketiga platform.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Sync asinkron di background menjaga UI tetap instan; bandwidth Supabase hemat karena hanya mengirim delta *outbox*.
7. **Risiko Implementasi & Ketergantungan:** Bergantung pada konsistensi clock jika mengandalkan timestamp klien — karena itu *cursor* sync harus selalu memakai **server timestamp / sequence** dari PostgreSQL, bukan jam perangkat klien.
8. **Rekomendasi Utama:** **Opsi A — Outbox Queue + Immutable Append-Only Transaction Ledger + Idempotency Key + Server-Timestamp Delta Sync**.
9. **Alternatif Cadangan:** Untuk rilis awal Android, jika pengguna hanya memakai 1 perangkat utama, tetap wajib memakai `idempotency_key` untuk transaksi, namun konflik master data dapat disederhanakan menjadi prompt pilihan manual ("Gunakan data perangkat ini" vs "Gunakan data cloud").

---

### `TQ-005` — State Management & Data Fetching Stack

1. **Rumusan Masalah:** Pengganti apa yang tepat untuk `AppContext.js` tunggal agar mendukung *Modular Monolith* (`DEC-018`) dan database SQLite lokal (`DEC-019`)?
2. **Kondisi & Kebutuhan MONERA:** 10+ modul MVP independen, reaktivitas UI cepat setelah transaksi disimpan, caching query, dan pemisahan tegas antara *persistent data* vs *ephemeral UI state*.
3. **Alternatif Realistis:**
   - **Opsi A:** **TanStack Query** (untuk async query ke repository lokal/cloud, caching, invalidation) + **Zustand** (untuk ephemeral UI/session/app-lock state per modul).
   - **Opsi B:** **Redux Toolkit + RTK Query**.
   - **Opsi C:** **React Context terpisah per modul** tanpa library tambahan.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Sangat ringan, TypeScript ergonomics sangat baik, memisahkan *server/DB state* dari *UI state*, invalidation mudah dipicu oleh *structured domain events*. Kekurangannya: menambah 2 library kecil yang stabil.
   - *Opsi B:* Terstruktur untuk tim besar, tetapi boilerplate lebih banyak dan kurang natural untuk query SQLite lokal dibanding TanStack Query.
   - *Opsi C:* Nol dependency baru, tetapi mudah memicu *re-render* berlebih dan memaksa developer menulis caching, loading, serta invalidation secara manual.
5. **Kompatibilitas Android, iOS, Web:** Keduanya 100% pure JS/TS dan kompatibel penuh di Android, iOS, dan Web.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Performa render jauh lebih baik karena selector granular Zustand dan cache query per layar di TanStack Query; gratis (MIT); maintenance modul sangat bersih.
7. **Risiko Implementasi & Ketergantungan:** Membutuhkan disiplin agar tidak menyimpan data keuangan sensitif dalam store persisten Zustand secara sembarangan (sumber kebenaran tetap SQLite).
8. **Rekomendasi Utama:** **Opsi A — TanStack Query + Zustand** (terbatas di dalam batas modul masing-masing sesuai *Modular Monolith*).
9. **Alternatif Cadangan:** **Zustand saja** dengan custom async hooks per modul apabila ingin mengurangi jumlah paket, selama invalidation antar-modul tetap lewat *structured events*.

---

### `TQ-006` — Strategi Build (EAS vs Local) & Hosting Web

1. **Rumusan Masalah:** Bagaimana strategi build Android/iOS dan hosting Web pendamping mengingat ruang disk lokal `C:` hanya tersisa **`1.99 GB` free**?
2. **Kondisi & Kebutuhan MONERA:** Prioritas 1 Android, prioritas 2 iOS, prioritas 3 Web (`DEC-017`). Mesin saat ini Windows dengan sisa disk `1.99 GB`, tanpa `adb` di PATH dan tanpa `eas-cli`.
3. **Alternatif Realistis:**
   - **Build Mobile:**
     - *Opsi A1:* **EAS Build (Cloud) + EAS Development Client**.
     - *Opsi A2:* Build Android Studio / Gradle secara lokal di Windows.
   - **Hosting Web Pendamping:**
     - *Opsi B1:* **Cloudflare Pages** atau **Vercel** untuk *static SPA export* (`expo export --platform web`).
     - *Opsi B2:* EAS Hosting atau VPS mandiri.
4. **Kelebihan & Kekurangan:**
   - *EAS Build (Opsi A1):* Tidak memakan 15–30 GB disk lokal untuk Android SDK/Gradle/Xcode, bisa mem-build iOS dari Windows, mendukung OTA update (`expo-updates`) dan signing terkelola. Kekurangannya: kuota gratis bulanan terbatas (antrean build di tier gratis).
   - *Local Gradle Build (Opsi A2):* Gratis tanpa antrean, tetapi **mustahil** dijalankan dengan sisa disk `1.99 GB` dan tidak bisa mem-build iOS di Windows.
   - *Cloudflare Pages / Vercel (Opsi B1):* CDN global cepat di Indonesia, HTTPS otomatis, gratis untuk fase awal, mudah dikelola dari Git.
5. **Kompatibilitas Android, iOS, Web:** Mengatasi seluruh target platform (`DEC-017`) dari mesin Windows.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Tier gratis EAS Build + Cloudflare Pages/Vercel menjaga biaya awal **Rp0**; keystore Android/iOS dikelola aman di EAS Secrets tanpa disimpan di repo Git.
7. **Risiko Implementasi & Ketergantungan:** Ketergantungan pada kuota build cloud gratis jika terlalu sering memicu native build; dapat dimitigasi dengan memakai satu *Development Build* stabil selama fase coding JS/TS.
8. **Rekomendasi Utama:** **EAS Build (Cloud)** untuk Android & iOS + **Cloudflare Pages (atau Vercel)** untuk Web pendamping, disertai pembersihan ruang disk lokal secukupnya sebelum `npm install` bersih.
9. **Alternatif Cadangan:** Jika di kemudian hari ruang disk lokal diperluas (>30 GB), build Android APK/AAB dapat dijalankan lokal via `npx expo run:android`, sementara Web tetap di static CDN.

---

### `TQ-007` — Monitoring & Observability

1. **Rumusan Masalah:** Bagaimana memantau crash dan error produksi tanpa melanggar privasi data finansial pengguna?
2. **Kondisi & Kebutuhan MONERA:** `DEC-021` menempatkan privasi data finansial sebagai prioritas utama; aplikasi harus stabil di perangkat Android yang beragam.
3. **Alternatif Realistis:**
   - **Opsi A:** **React Error Boundary + Structured Local Logger** (di fase dev/MVP awal) + **Sentry React Native dengan `beforeSend` PII & Financial Data Scrubber** sebelum rilis publik.
   - **Opsi B:** Tanpa monitoring eksternal sama sekali (hanya Google Play Vitals).
   - **Opsi C:** Telemetry/session-replay penuh *(ditolak — berisiko merekam layar saldo & transaksi sensitif)*.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Memberikan stack trace akurat (TypeScript source maps) tanpa mengirim nominal, deskripsi transaksi, nama dompet, atau token; tier gratis Sentry memadai untuk tahap awal.
   - *Opsi B:* Privasi tinggi dan nol integrasi, tetapi error non-fatal (seperti gagal sync atau error migrasi SQLite) sulit dideteksi.
5. **Kompatibilitas Android, iOS, Web:** `@sentry/react-native` dan SDK Web mendukung ketiganya (atau diisolasi di adapter `infrastructure/monitoring/`).
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Overhead kecil; wajib ada aturan *redaction* ketat agar tidak melanggar `DEC-021`.
7. **Risiko Implementasi & Ketergantungan:** Risiko tidak sengaja mengirim pesan error yang memuat input pengguna (mis. deskripsi transaksi); wajib dicegah dengan tidak pernah memasukkan nilai finansial/PII ke pesan `Error` dan memfilter payload di `beforeSend`.
8. **Rekomendasi Utama:** **Opsi A — Error Boundary + Structured Local Logger (dengan redaction) pada fase dev, ditambah Sentry (PII-scrubbed, tanpa session replay) sebelum rilis Android publik**.
9. **Alternatif Cadangan:** Mengandalkan **Google Play Console (Android Vitals) + Local Diagnostic Log Export (opt-in oleh pengguna)** bila Project Owner menginginkan nol pihak ketiga untuk telemetri.

---

### `TQ-008` — Format Aset Visual `2.5D Cute Glossy` Mone & Ikon UI

1. **Rumusan Masalah:** Format aset apa yang digunakan untuk ilustrasi **2.5D Cute Glossy** Mone Logo & Mone Mascot serta ikon Application UI agar ringan, tajam, dan konsisten?
2. **Kondisi & Kebutuhan MONERA:** Arah visual resmi adalah **2.5D Cute Glossy** (*dimensional illustration* lembut, bukan *full 3D rendering*), sedangkan **Application UI** harus tetap *clean*, modern, dan ringan (`DEC-005`, `DEC-015`, `DEC-016`).
3. **Alternatif Realistis:**
   - **Aset Mone:**
     - *Opsi A1:* **WebP/PNG transparan multi-resolusi (`@1x/@2x/@3x`)** untuk logo & pose statis + **Lottie JSON ringan** secara selektif untuk animasi micro-interaction/onboarding.
     - *Opsi A2:* **Rive** (state-machine animasi interaktif).
     - *Opsi A3:* Full 3D GLB/Three.js *(ditolak — bertentangan dengan arahan resmi 2.5D Cute Glossy)*.
   - **Ikon UI:** **`lucide-react-native` (`react-native-svg`)** atau `@expo/vector-icons`.
4. **Kelebihan & Kekurangan:**
   - *Opsi A1:* Didukung penuh oleh `expo-image` / RN `Image`, mudah diproduksi oleh ilustrator 2.5D, ukuran file kecil dengan WebP, tidak membebani CPU/GPU Android entry-level. Lottie cukup dipakai pada momen kunci (onboarding/achievement).
   - *Opsi A2 (Rive):* State machine bagus untuk ekspresi dinamis, tetapi membutuhkan keahlian khusus desainer Rive dan runtime native tambahan.
5. **Kompatibilitas Android, iOS, Web:** WebP/PNG + `lucide-react-native` (`react-native-svg`) + `lottie-react-native` (atau Reanimated) kompatibel di Android, iOS, dan Web.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Ukuran APK tetap kecil dan FPS scroll UI tetap tinggi karena Application UI menggunakan ikon vektor bersih dan aset 2.5D hanya ditempatkan secara selektif.
7. **Risiko Implementasi & Ketergantungan:** Aset PNG tanpa kompresi dapat membengkakkan ukuran APK; wajib menerapkan budget ukuran aset (WebP) dan caching via `expo-image`.
8. **Rekomendasi Utama:** **WebP/PNG transparan teroptimasi (via `expo-image`) untuk Mone Logo & Mone Mascot + animasi `react-native-reanimated` / Lottie ringan selektif + `lucide-react-native` untuk ikon UI**.
9. **Alternatif Cadangan:** Jika aset Lottie belum tersedia saat MVP, gunakan **WebP/PNG statis per mood Mone + animasi ringan `react-native-reanimated`** (tanpa runtime Lottie terlebih dahulu).

---

### `TQ-009` — Initial Git Commit & Pembersihan Legacy Workspace

1. **Rumusan Masalah:** Kapan *initial commit* pada branch `main` dilakukan dan bagaimana urutan aman membersihkan kode prototipe JS lama serta folder duplikat `monera/`?
2. **Kondisi & Kebutuhan MONERA:** Git sudah diinisialisasi (`main`, 0 commit), `.gitignore` terverifikasi aktif, dan backup eksternal terverifikasi SHA-256 (`53/53` file) sudah tersedia di `c:\Users\Hype\Downloads\monera-backups\monera-v2-reset-backup-20261125-211831`.
3. **Alternatif Realistis:**
   - **Opsi A (Two-Step Clean Baseline — Rekomendasi Utama):**
     1. Lakukan *initial commit* di `main` **khusus untuk fondasi aman** (`.gitignore`, `.env.example`, dan seluruh `docs/*.md`).
     2. Setelah persetujuan Project Owner, bersihkan kode prototipe lama (`app/`, `src/`, `package*.json`, `app.json`, `babel.config.js`, `README.md`, `node_modules/`, `.expo/`) dan folder duplikat `monera/` dari root (aman karena backup SHA-256 sudah tersimpan di luar repo).
     3. Lanjutkan bootstrap proyek baru melalui *feature branch* (`chore/expo-ts-bootstrap`).
   - **Opsi B:** Commit semua file prototipe lama + `monera/` ke `main` terlebih dahulu, baru hapus di commit kedua *(membuat riwayat `main` penuh dengan 24 file duplikat `monera/` yang memang ditolak oleh `DEC-008`)*.
   - **Opsi C:** Hapus semua file lama dulu tanpa commit dokumentasi terlebih dahulu.
4. **Kelebihan & Kekurangan:**
   - *Opsi A:* Branch `main` tetap super bersih sejak commit pertama, seluruh riwayat dokumentasi arsitektur terlacak aman di Git, dan `node_modules/` lama (341 MB) dibersihkan sehingga membebaskan ruang disk `C:` untuk bootstrap baru.
5. **Kompatibilitas Android, iOS, Web:** Tidak terkait runtime, tetapi menjaga kebersihan struktur repo lintas platform.
6. **Dampak (Performa, Keamanan, Biaya, Maintenance):** Membebaskan ~341 MB ruang disk lokal saat `node_modules/` lama dibersihkan; nol risiko kehilangan kode lama karena backup eksternal sudah terverifikasi.
7. **Risiko Implementasi & Ketergantungan:** Wajib memastikan `.env` lokal tetap tidak ikut terhapus atau tetap terabaikan `.gitignore` saat pembersihan berlangsung.
8. **Rekomendasi Utama:** **Opsi A — Initial commit `docs/` + `.gitignore` + `.env.example` di `main`, diikuti pembersihan terkendali kode lama & `monera/` setelah persetujuan eksplisit Project Owner**.
9. **Alternatif Cadangan:** Jika Project Owner ingin menyimpan kode prototipe lama di dalam riwayat Git juga, simpan pada branch terpisah `archive/legacy-prototype` sebelum menghapusnya dari `main`.

---

## 4. Perbandingan Alternatif Teknologi

| Area (`TQ`) | Opsi Direkomendasikan | Alternatif Lain yang Dievaluasi | Alasan Utama Pemilihan |
| :--- | :--- | :--- | :--- |
| **`TQ-001` SDK** | **Expo SDK 58** (clean bootstrap + `expo-doctor`) | SDK lebih lama (54/55), Bare RN CLI | Sejalan dengan paket modern & RN terbaru; Bare RN melanggar `DEC-018`. |
| **`TQ-002` Local DB** | **`expo-sqlite` + Drizzle ORM** | WatermelonDB, PowerSync, AsyncStorage | ACID relasional, query analitik cepat, first-party Expo, tanpa biaya SaaS tambahan. |
| **`TQ-003` Local Security** | **`expo-secure-store` + OS Encryption + PIN/Biometric** | Full SQLCipher, Plaintext AsyncStorage | Keseimbangan keamanan kredensial, keandalan recovery, performa, & dukungan Web. |
| **`TQ-004` Sync & Conflict** | **Outbox Queue + Append-Only Ledger + Idempotency Key + LWW** | CRDT penuh, Naive Overwrite | Nol duplikasi transaksi, deterministik untuk saldo, payload delta hemat. |
| **`TQ-005` State & Query** | **TanStack Query + Zustand** | Redux Toolkit, Multiple React Contexts | Ringan, TS-first, memisahkan cache DB dari ephemeral UI state per modul. |
| **`TQ-006` Build & Web** | **EAS Build (Cloud) + Cloudflare Pages / Vercel** | Local Gradle Build, VPS | Mengatasi disk `C:` `1.99 GB` free & mendukung build iOS dari Windows tanpa Mac. |
| **`TQ-007` Monitoring** | **Error Boundary + Local Logger + Sentry (PII-Scrubbed)** | Tanpa crash reporting, Full Session Replay | Deteksi crash produksi akurat sambil menjaga privasi data finansial (`DEC-021`). |
| **`TQ-008` Visual Assets** | **WebP/PNG (`expo-image`) + Lottie selektif + `lucide-react-native`** | Rive, Full 3D GLB | Mendukung **2.5D Cute Glossy** secara ringan & melarang *full 3D* berat. |
| **`TQ-009` Git & Cleanup** | **Initial commit `docs/` + `.gitignore`, lalu cleanup legacy** | Commit legacy ke `main`, Hapus tanpa commit | Menjaga `main` bersih sejak commit 1 & membebaskan ~341 MB disk dari `node_modules/` lama. |

---

## 5. Recommended Technical Stack (Proposed Baseline)

> **Status:** **PROPOSED** (Menunggu persetujuan Project Owner sebelum menjadi bagian resmi Master Blueprint)

| Lapisan | Teknologi / Pola yang Diusulkan | Peran Utama |
| :--- | :--- | :--- |
| **Core Framework** | React Native + Expo SDK 58 + TypeScript (`strict: true`) | Basis aplikasi lintas platform |
| **Routing** | Expo Router (typed routes + route guards PIN/Onboarding) | Navigasi berbasis file |
| **Architecture** | Modular Monolith (`core/`, `shared/`, `infrastructure/`, `modules/`) | Isolasi domain & *dependency contracts* |
| **Local Persistence** | `expo-sqlite` + Drizzle ORM (+ Web adapter bila diperlukan) | Ledger relasional ACID & *offline-first* |
| **State & Query** | TanStack Query + Zustand (terisolasi per modul) | Cache query lokal/sync & UI state ringan |
| **Security & Auth Storage** | `expo-secure-store`, `expo-local-authentication`, `expo-crypto` | Token sesi, PIN verifier, biometrik, UUID |
| **Backend & Cloud Sync** | Supabase (PostgreSQL, Auth, Storage, RLS, RPC) + Outbox Sync | Isolasi user RLS & sinkronisasi idempoten |
| **UI, Icons & Mone 2.5D** | Komponen RN *clean* + `lucide-react-native` + `expo-image` (WebP/PNG 2.5D Cute Glossy) + Reanimated/Lottie selektif | Tampilan ringan, modern, responsif |
| **Quality & Testing** | Jest + `@testing-library/react-native` + ESLint + `tsc --noEmit` | Uji unit finansial, sync, & komponen |
| **Build & Hosting** | EAS Build (Android/iOS) + Cloudflare Pages / Vercel (Web) | Build tanpa beban disk lokal + CDN Web |
| **Observability** | Error Boundary + Structured Logger + Sentry (PII-scrubbed) | Diagnostik error tanpa bocor data finansial |

---

## 6. Cross-Platform Compatibility Matrix

| Kapabilitas | Android (Prioritas 1) | iOS (Prioritas 2) | Web Pendamping (Prioritas 3) | Strategi Adapter |
| :--- | :--- | :--- | :--- | :--- |
| **UI & Expo Router** | Penuh | Penuh | Penuh (butuh `react-dom` & `react-native-web`) | Layout responsif + safe area |
| **Local Database (`expo-sqlite`)** | Native SQLite penuh | Native SQLite penuh | WASM/OPFS (butuh COOP/COEP) atau IndexedDB adapter | `DatabasePort` di `infrastructure/db/` |
| **Secure Storage (`expo-secure-store`)** | Android Keystore | iOS Keychain | **Tidak tersedia native** (session browser/memory/cookie aman) | `SecureStoragePort` dengan dokumentasi batas Web |
| **Biometric (`expo-local-authentication`)** | Fingerprint / Face | FaceID / TouchID | Terbatas / WebAuthn opsional (fallback PIN) | `AuthLockPort` (*graceful fallback* ke PIN) |
| **2.5D Mone Assets (`expo-image` WebP/PNG)** | Penuh | Penuh | Penuh | Resolusi adaptif & lazy loading |
| **CSV / JSON Export & Restore** | `expo-file-system` + `expo-sharing` | `expo-file-system` + `expo-sharing` | Browser Blob Download & File Input | `FilePortabilityPort` per platform |

---

## 7. Security & Financial Data Integrity Considerations

1. **Perlindungan Integritas Uang (`DEC-013`, `DEC-019`):**
   - Semua nominal disimpan sebagai **integer minor unit** + `currency_code` eksplisit (`IDR` default) + parser input lokal Indonesia yang aman terhadap pemisah ribuan `.` dan desimal `,`.
   - Transaksi tidak pernah dihapus atau diubah nominalnya secara diam-diam; pembatalan wajib menggunakan **immutable reversal record**.
2. **Anti-Duplikasi Sync (`DEC-019`):**
   - Setiap transaksi dan mutasi outbox menggunakan UUIDv4/v7 yang dibuat sekali saat aksi pengguna + `idempotency_key` dengan constraint unik di SQLite lokal dan PostgreSQL.
3. **Isolasi Multi-User & RLS (`DEC-020`, `DEC-021`):**
   - Setiap tabel PostgreSQL wajib mengaktifkan **Row Level Security (RLS)** (`auth.uid() = user_id`).
   - Database lokal wajib mengikat baris data dengan `owner_scope_id` agar transisi *guest → login* atau pergantian akun di perangkat tidak pernah mencampur data.
4. **Kredensial, PIN & Biometrik (`DEC-021`):**
   - Token Supabase Auth, PIN hash+salt, dan metadata kunci disimpan hanya di `expo-secure-store` (bukan `AsyncStorage`).
   - Akses aplikasi mendukung lockout sementara setelah beberapa kali percobaan PIN gagal.
5. **Privasi Observability:**
   - Error logger dan Sentry (jika diaktifkan) wajib memblokir pengiriman nominal transaksi, deskripsi, nama akun/dompet, dan token.

---

## 8. Cost & Maintenance Considerations

| Aspek | Estimasi Fase Awal (MVP) | Catatan Jangka Panjang |
| :--- | :--- | :--- |
| **Supabase (DB, Auth, Storage)** | **Gratis (Free Tier)** selama pengembangan & pengguna awal | Skala ke Pro Tier (~USD 25/bln) saat MAU, ukuran DB, atau kebutuhan backup harian PITR meningkat. |
| **EAS Build (Android / iOS)** | **Gratis (Free Tier)** dengan kuota build bulanan terbatas | Gunakan Development Build stabil untuk mengurangi frekuensi cloud build. |
| **Web Hosting (Cloudflare Pages / Vercel)** | **Gratis (Free Tier)** untuk static SPA | Bandwidth & CDN cepat tanpa biaya server backend tambahan. |
| **Observability (Sentry)** | **Gratis (Developer Tier)** | Tetap di tier gratis dengan sampling error terkontrol. |
| **Maintenance Codebase** | Rendah–Sedang | TypeScript `strict` + *Modular Monolith* + unit test logika finansial mencegah biaya refactor besar saat menambah modul Bisnis & POS / Investasi (`DEC-011`). |

---

## 9. Dependency & Implementation Risks

1. **Kompatibilitas Expo SDK 58 + React 19 (`TQ-001`):** Wajib diuji dengan `npx expo install --check` sebelum coding fitur dimulai; jika ada library krusial yang gagal build, gunakan cadangan versi SDK stabil terdekat.
2. **Keterbatasan Disk `C:` (`1.99 GB` free):** Instalasi ulang `node_modules/` bersih membutuhkan pembersihan `node_modules/` lama (~341 MB) dan pengawasan ruang disk (EAS Build cloud membantu menghindari beban Android SDK 15–30 GB).
3. **Kesenjangan Keamanan Web vs Mobile (`TQ-003`):** Browser tidak memiliki hardware Keystore; pengguna Web pendamping harus mendapat penanganan sesi yang aman tanpa menyimpan PIN/secret sensitif secara plaintext di `localStorage`.
4. **Kompleksitas Migrasi Skema Offline (`TQ-002`):** Perubahan skema SQLite di perangkat pengguna yang jarang online menuntut versioning migrasi yang teruji mundur dan maju.
5. **Beban Aset 2.5D & Performa Android Entry-Level (`TQ-008`):** Aset gambar tanpa kompresi WebP atau penggunaan animasi berat di dalam daftar transaksi panjang dapat menurunkan FPS.

---

## 10. Proposed Decision Summary

| TQ ID | Topik | Rekomendasi Utama (Proposed) | Alternatif Cadangan |
| :--- | :--- | :--- | :--- |
| `TQ-001` | Target Expo SDK | **Expo SDK 58** (clean bootstrap + `npx expo install --check`) | Turun ke SDK stabil terdekat jika ada blocker native module |
| `TQ-002` | Local-First DB Engine | **`expo-sqlite` + Drizzle ORM** (+ Web adapter/IndexedDB fallback) | `expo-sqlite` SQL runner tanpa ORM + IndexedDB Web |
| `TQ-003` | Enkripsi DB Lokal | **`expo-secure-store` (tokens/PIN) + OS encryption + PIN/Biometric lock** | Tambah **SQLCipher** native bila lolos uji performa & recovery |
| `TQ-004` | Sync & Konflik | **Outbox Queue + Append-Only Ledger + Idempotency Key + LWW** | Prompt konflik manual sederhana pada master data |
| `TQ-005` | State & Data Fetching | **TanStack Query + Zustand** (terisolasi per modul) | Zustand + custom async hooks per modul |
| `TQ-006` | Build & Web Hosting | **EAS Build (Cloud)** + **Cloudflare Pages / Vercel** | Local Android build (jika disk >30 GB) + static CDN |
| `TQ-007` | Monitoring & Observability | **Error Boundary + Structured Local Logger + Sentry (PII-scrubbed)** | Google Play Vitals + opt-in diagnostic log export |
| `TQ-008` | Aset 2.5D Mone & Ikon | **WebP/PNG (`expo-image`) + Lottie selektif + `lucide-react-native`** | WebP/PNG statis + animasi `reanimated` ringan |
| `TQ-009` | Git Initial Commit & Cleanup | **Initial commit `docs/` + `.gitignore` di `main`, lalu cleanup legacy** | Branch `archive/legacy-prototype` sebelum cleanup `main` |

---

## 11. Questions Requiring Project Owner Approval

Mohon persetujuan atau penyesuaian Project Owner atas poin-poin berikut sebelum memasuki **Stage 5 (Master Blueprint)**:

1. **Persetujuan Paket Rekomendasi `TQ-001` s.d. `TQ-008`:** Apakah seluruh rekomendasi utama pada tabel Bagian 10 disetujui sebagai dasar penyusunan Master Blueprint, atau ada opsi cadangan/alternatif lain yang Anda pilih (misalnya apakah **SQLCipher** di `TQ-003` ingin diwajibkan sejak MVP)?
2. **Persetujuan `TQ-009` (Initial Commit & Pembersihan Legacy Workspace):**
   - Apakah Anda menyetujui dilakukannya **initial commit** pada branch `main` untuk fondasi dokumentasi + `.gitignore` + `.env.example` terlebih dahulu?
   - Setelah commit awal tersebut, apakah Anda menyetujui **pembersihan/pengarsipan kode prototipe lama dan folder duplikat `monera/`** dari root workspace (mengingat backup SHA-256 eksternal sudah terverifikasi)?
3. **Preferensi Layanan Eksternal Spesifik:**
   - Untuk hosting Web pendamping (`TQ-006`): apakah memilih **Cloudflare Pages** atau **Vercel**?
   - Untuk crash monitoring (`TQ-007`): apakah menyetujui penggunaan **Sentry (PII-scrubbed)** pada rilis produksi atau cukup **Play Vitals + log lokal** terlebih dahulu?
