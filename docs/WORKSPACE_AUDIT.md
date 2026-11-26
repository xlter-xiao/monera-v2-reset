# MONERA — Deep Workspace Audit Report

**Tanggal Audit:** 2026-11-25  
**Lokasi Workspace:** `c:\Users\Hype\Downloads\monera-v2-reset`  
**Sifat Audit:** Read-Only (tidak ada file/folder yang dihapus, dipindahkan, atau dimodifikasi; tidak ada dependency yang diinstal; Git belum diinisialisasi)  
**Referensi Keputusan:** [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md), [DECISIONS.md](./DECISIONS.md), [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md)

---

## 1. Executive Summary

Audit menyeluruh terhadap `c:\Users\Hype\Downloads\monera-v2-reset` mengonfirmasi bahwa workspace saat ini berisi **prototipe awal JavaScript (Expo + React Native)** yang dibuat sebelum keputusan **Full Rebuild** (`DEC-007`) ditetapkan.

### Temuan Utama (Fakta)
1. **Duplikasi Terkonfirmasi di `monera/`:** Dari **24 file** kode dan konfigurasi yang dibandingkan antara root dan subdirektori `monera/`, **21 file identik secara byte (SHA-256)**, **1 file hanya ada di root** (`.env`), dan **2 file berbeda** (`package.json` serta `package-lock.json`). Folder `monera/` merupakan snapshot lebih awal (Expo `~51.0.0`, React `18.2.0`, RN `0.74.0`), sedangkan root sudah dinaikkan versinya ke Expo `^58.0.26` (`react 19.3.0`, `react-native 0.88.1`) dan telah menjalankan `npm install`.
2. **Ketidaksiapan Fondasi untuk Rebuild:** Codebase eksisting masih 100% JavaScript tanpa `tsconfig.json`, tanpa test suite, tanpa Error Boundary, menggunakan `AsyncStorage` JSON tunggal yang tidak terenkripsi (`monera.appstate.v1`), memakai ID berbasis `Date.now()`, dan memiliki struktur datar (bukan *Modular Monolith*).
3. **Risiko Keamanan Pra-Git (Kritis):** Tidak ada `.git` maupun `.gitignore` di root maupun `monera/`. File `.env` sudah ada di root (saat ini masih kosong/belum diisi kredensial). Menginisialisasi Git tanpa `.gitignore` terlebih dahulu berisiko melacak `.env`, `node_modules/`, dan artefak `.expo/` ke riwayat Git.
4. **Kejelasan Kegagalan Verifikasi Dokumentasi Sebelumnya:** Kegagalan `Exited with code 1` pada percobaan verifikasi pertama disebabkan oleh *shell escaping error* pada tanda kutip ganda PowerShell (`InvalidRegex`), bukan kerusakan isi dokumen. Pemeriksaan langsung terhadap ketiga dokumen `docs/` memastikan seluruh ID (`DEC-001`–`DEC-021`, `OQ-001`–`OQ-015`, `SPEC-001`–`SPEC-009`) valid dan konsisten.

---

## 2. Workspace Inventory

### 2.1 Root Workspace (`c:\Users\Hype\Downloads\monera-v2-reset`)

| Path / Item | Tipe | Ukuran / Jumlah | Keterangan Factual |
| :--- | :--- | :--- | :--- |
| `.expo/` | Direktori | 3 file (`devices.json`, `settings.json`, `README.md`) | Cache/state lokal Expo CLI (`urlRandomness`, `devices: []`) |
| `app/` | Direktori | 7 file `.js` | Rute Expo Router (`_layout.js`, `(tabs)/_layout.js`, `index.js`, `transaksi.js`, `aset.js`, `lainnya.js`, `transaksi/tambah.js`) |
| `assets/` | Direktori | 0 file (kosong) | Belum ada aset ikon, splash screen, atau ilustrasi Mone |
| `docs/` | Direktori | 3 file `.md` | Dokumentasi resmi (`PROJECT_FOUNDATION.md`, `DECISIONS.md`, `OPEN_QUESTIONS.md`) |
| `monera/` | Direktori | Salinan nested project | Snapshot lama prototipe (lihat Bagian 3) |
| `node_modules/` | Direktori | 322 folder top-level | Hasil `npm install` pada `11/23/2026 12:42:07 AM` |
| `src/` | Direktori | 11 file `.js` | `components/mone/`, `components/ui/`, `lib/`, `state/`, `theme/` |
| `.env` | File | 178 bytes | Ada di root; variabel kosong (`len=0`, identik ukuran dengan `.env.example`) |
| `.env.example` | File | 178 bytes | Template variabel `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY` |
| `app.json` | File | 308 bytes | Konfigurasi Expo dasar |
| `babel.config.js` | File | 108 bytes | Preset `babel-preset-expo` |
| `package.json` | File | 939 bytes | Manifest proyek `monera` v2.0.0 |
| `package-lock.json` | File | 279,642 bytes | Lockfile penuh hasil instalasi npm |
| `README.md` | File | 2,872 bytes | Dokumentasi status prototipe v2 reset |
| `.git/` | — | **Tidak ada** | Version control belum diinisialisasi |
| `.gitignore` | — | **Tidak ada** | Belum tersedia di root |
| `tsconfig.json` | — | **Tidak ada** | Belum tersedia di root |
| `eas.json` | — | **Tidak ada** | Belum ada konfigurasi build EAS |

### 2.2 Inventaris Source Code (`app/` dan `src/`)

- **Layout & Navigasi (`app/`):**
  - `app/_layout.js` (1,136 B): Memuat font `PlusJakartaSans` (`400`, `500`, `600`, `700`), `ThemeProvider`, `AppProvider`, dan `Stack`.
  - `app/(tabs)/_layout.js` (1,340 B): 4 tab (`Dashboard`, `Transaksi`, `Aset`, `Lainnya`) dengan ikon emoji.
  - `app/(tabs)/index.js` (3,654 B): Dashboard saldo dompet aktif, tombol `+ Catat Transaksi`, dan 5 aktivitas terbaru.
  - `app/(tabs)/transaksi.js` (3,171 B): Daftar transaksi & aksi `REVERSE_TRANSACTION`.
  - `app/(tabs)/aset.js` (2,441 B): Grid 6 tipe `ASSET_TYPES`; hanya `dompet` yang menampilkan jumlah, 5 lainnya placeholder *"Segera"*.
  - `app/(tabs)/lainnya.js` (3,608 B): Profil lokal/cloud status, placeholder gamifikasi (XP & Coins), pemilih mode tampilan (`system`/`light`/`dark`), dan pemilih 5 palet tema.
  - `app/transaksi/tambah.js` (5,682 B): Form input pengeluaran/pemasukan (Nominal, Dompet, Deskripsi dengan wording `"Pengeluaran ini untuk apa?"`, Kategori, Simpan).
- **Domain, State & UI (`src/`):**
  - `src/lib/money.js` (747 B): `toMinorUnit`, `formatRupiah`, `addMoney`, `subtractMoney`.
  - `src/lib/supabaseClient.js` (904 B): Membuat client Supabase jika env tersedia; menggunakan `AsyncStorage` untuk session auth.
  - `src/state/AppContext.js` (5,724 B): Reducer + React Context dengan `ASSET_TYPES` (6 tipe tetap), `wallets`, `categories`, `transactions`, `gamification`, dan persistensi ke `AsyncStorage`.
  - `src/theme/palettes.js` (2,035 B): 5 palet warna (`oceanMint`, `deepTeal`, `mintGold`, `lagoon`, `nightMint`).
  - `src/theme/ThemeProvider.js` (2,238 B): Persistensi pilihan palet dan mode terang/gelap/sistem ke `AsyncStorage`.
  - `src/theme/typography.js` (546 B): Skala font, spacing, dan radius awal.
  - `src/components/mone/MoneMascot.js` (2,306 B): Animasi bounce `Animated.loop` dengan placeholder emoji berdasarkan `mood`.
  - `src/components/ui/`: `AmountText.js` (894 B), `AppButton.js` (1,408 B), `AppCard.js` (631 B), `EmptyState.js` (941 B).

---

## 3. Root vs Nested Directory (`monera/`) Comparison

Perbandingan hash SHA-256 dilakukan terhadap seluruh file non-`node_modules` / non-`.expo` / non-`docs` antara root dan `monera/`:

| Kategori Perbandingan | Jumlah | Detail File |
| :--- | :---: | :--- |
| **IDENTICAL (SHA-256 sama persis)** | 21 | `.env.example`, `app.json`, `babel.config.js`, `README.md`, seluruh 7 file di `app/`, seluruh 11 file di `src/` |
| **ONLY_IN_ROOT** | 1 | `.env` (178 B) — tidak ada di `monera/` |
| **DIFFERENT** | 2 | `package.json` dan `package-lock.json` |
| **ONLY_IN_MONERA** | 0 | Tidak ada file unik di `monera/` |
| **Direktori Kosong / Artefak** | — | `monera/assets/` kosong; `monera/node_modules/` tidak ada; `monera/.expo/` tidak ada; `monera/.gitignore` tidak ada |

### Detail Perbedaan `package.json` & `package-lock.json`

| Aspek | Root (`c:\Users\Hype\Downloads\monera-v2-reset`) | Nested (`monera/`) |
| :--- | :--- | :--- |
| **Timestamp** | `11/23/2026 12:38–12:42 AM` | `11/22/2026 11:33–11:38 PM` |
| **Expo SDK** | `^58.0.26` | `~51.0.0` |
| **Expo Router** | `~58.0.32` | `~3.5.0` |
| **React / React Native** | `19.3.0` / `0.88.1` | `18.2.0` / `0.74.0` |
| **AsyncStorage** | `2.2.0` | `1.23.1` |
| **React Navigation** | `@react-navigation/native ^6.1.0`, `bottom-tabs ^6.5.0` | `@react-navigation/native ^6.1.0`, `bottom-tabs ^6.5.0` |
| **`package-lock.json`** | Lockfile penuh (279,642 B) | Stub kosong (94 B, `"packages": {}`, `"name": "monera-v2-reset"`) |

**Analisis Fakta:** `monera/` adalah salinan prototipe versi lebih awal (Expo 51) sebelum konfigurasi dependency di root diperbarui ke Expo 58 dan dijalankan `npm install`. Tidak ada logika bisnis atau aset unik di `monera/` yang tidak dimiliki root.

---

## 4. Technical Audit

### 4.1 React Native & Expo Configuration
- **Fakta:** `app.json` mengatur `platforms: ["android", "web"]` — **`"ios"` belum tercantum**, padahal `DEC-017` mensyaratkan kesiapan Android, iOS, dan Web sejak awal.
- **Fakta:** Belum ada konfigurasi `icon`, `splash`, `adaptiveIcon`, maupun aset gambar di `assets/`.
- **Fakta:** Root `package.json` mencampur `expo ^58.0.26` dan `expo-router ~58.0.32` dengan `@react-navigation/native ^6.1.0` dan `@react-navigation/bottom-tabs ^6.5.0` (yang pada SDK baru berpotensi konflik peer dependency atau ketidakcocokan versi).

### 4.2 JavaScript & TypeScript Readiness
- **Fakta:** Seluruh 18 file kode ditulis dalam JavaScript (`.js`). Tidak ada `tsconfig.json`, tidak ada `typescript` maupun `@types/react` di `package.json`, dan tidak ada konfigurasi linter/formatter (ESLint/Prettier).
- **Kesimpulan:** Tidak ada aset TypeScript yang dapat langsung dipakai ulang tanpa penulisan ulang/migrasi tipe penuh sesuai `DEC-018`.

### 4.3 Navigation Structure
- **Fakta:** Menggunakan `expo-router` file-based routing (`Stack` di root, `Tabs` di `(tabs)/`, dan rute modal/push `/transaksi/tambah`).
- **Temuan:** Belum ada *route guards* (PIN lock gate, onboarding gate yang skippable, auth state), belum ada dukungan *typed routes*, dan tab bar memakai emoji `Text` alih-alih komponen ikon vektor/desain sistem.

### 4.4 State Management & Code Organization
- **Fakta:** Seluruh state domain (`wallets`, `categories`, `transactions`, `gamification`) digabung dalam satu file `src/state/AppContext.js` (React Context + `useReducer`).
- **Temuan Arsitektur:**
  - Tidak memenuhi prinsip **Modular Monolith** (`DEC-018`): belum ada pemisahan modul independen, kontrak dependensi, *structured events*, ataupun *fault isolation*.
  - Pembuatan ID memakai `w_${Date.now()}`, `c_${Date.now()}`, `t_${Date.now()}` (`AppContext.js:44,52,62,80,110`). Pola ini **tidak aman untuk local-first + cloud sync** (`DEC-019`) karena berisiko tabrakan ID pada operasi cepat atau multi-perangkat.

### 4.5 Existing Data Storage & Financial Integrity
- **Fakta:** Data transaksi & dompet disimpan sebagai satu blob JSON di `AsyncStorage` (`monera.appstate.v1`).
- **Temuan Kritis:**
  - **Silent data loss risk:** Kegagalan `AsyncStorage.setItem` diabaikan dengan `.catch(() => {})` (`AppContext.js:151`), dan error parsing JSON saat startup menimpa state dengan objek kosong (`AppContext.js:142-144`).
  - **Kinerja & Skala:** Menyimpan seluruh array `transactions` dalam satu string JSON akan melambat dan rentan gagal seiring pertumbuhan data.
  - **Validasi Input (`tambah.js`):** `Number(amount) > 0` tidak menangani pemisah ribuan lokal Indonesia (`.` atau `,`), sehingga input seperti `"10.000"` atau `"10,5"` berisiko menghasilkan `NaN` atau nominal salah.
  - **Nilai Positif (Referensi):** Prinsip integer minor unit di `money.js` serta pola *immutable reversal* di `AppContext.js:94-124` (menambah transaksi pembalik alih-alih menghapus record asli) sesuai untuk audit trail dan layak dipertahankan sebagai konsep referensi (`SPEC-005`).

### 4.6 Supabase Integration & Environment Configuration
- **Fakta:** `src/lib/supabaseClient.js` memeriksa `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`, dan mengembalikan `null` jika kosong.
- **Temuan:**
  - Menggunakan `AsyncStorage` sebagai storage token auth Supabase (tidak terenkripsi).
  - `detectSessionInUrl: false` perlu ditinjau khusus untuk platform Web pendamping (`DEC-017`).
  - Belum ada lapisan sinkronisasi offline, *outbox queue*, *idempotency key*, maupun penanganan konflik (`DEC-019`).

### 4.7 Error Handling, Testing Setup & Build Configuration
- **Error Handling:** Tidak ada React Error Boundary, tidak ada logging terstruktur, dan beberapa `catch` block kosong.
- **Testing Setup:** **Nihil.** Tidak ada unit test, integration test, test runner (`jest`/`vitest`), maupun script `"test"` di `package.json`.
- **Build Configuration:** Hanya ada script `"start"`, `"android"`, `"web"`. Belum ada script `"ios"`, `"lint"`, `"typecheck"`, maupun konfigurasi EAS Build (`eas.json`).

---

## 5. Security Findings

### 5.1 Pemeriksaan `.env` & Environment Secrets (Tanpa Membaca/Menampilkan Nilai)
- **Root `.env`:** Ada (`178 bytes`). Pemeriksaan panjang nilai key menunjukkan `EXPO_PUBLIC_SUPABASE_URL` memiliki `len=0` (`has_value=False`) dan `EXPO_PUBLIC_SUPABASE_ANON_KEY` memiliki `len=0` (`has_value=False`). **Saat ini belum berisi nilai rahasia.**
- **Root `.env.example` & `monera/.env.example`:** Ada (`178 bytes`), keduanya berisi placeholder kosong.
- **`monera/.env`:** Tidak ada.

### 5.2 Pemindaian Source Code & Konfigurasi
- Pemindaian pola kredensial (`eyJ...`, `sk_live`, `sk_test`, `AIza...`, `supabase.co`, `password`, `secret`, `token`, `apiKey`, `EXPO_PUBLIC_`) di seluruh file `app/`, `src/`, `monera/app/`, `monera/src/`, `app.json`, `babel.config.js`, dan `package.json` menghasilkan **0 kredensial atau API key hardcoded**.
- Referensi yang ditemukan hanya nama variabel environment `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` dan parameter `autoRefreshToken` di `supabaseClient.js`.

### 5.3 Temuan Risiko Keamanan Sebelum Git & Implementasi
1. **Tidak Ada `.gitignore` Saat `.env` Sudah Ada di Root [HIGH]:**
   Jika `git init` dan `git add .` dijalankan sebelum `.gitignore` dibuat, maka `.env`, `node_modules/`, dan `.expo/` akan langsung masuk ke Git commit pertama. Sekalipun `.env` saat ini kosong, file tersebut akan terus terlacak oleh Git dan berisiko membocorkan kredensial di masa depan saat diisi.
2. **Penyimpanan Token & Data Keuangan di `AsyncStorage` Plaintext [HIGH]:**
   `supabaseClient.js` menyimpan token sesi ke `AsyncStorage` (tidak aman terhadap akses root/backup lokal). Ini bertentangan dengan `DEC-021` yang mewajibkan *secure local credential storage*.
3. **Tidak Ada PIN / Biometric Lock & Validasi Integritas Lokal [HIGH]:**
   Saat ini tidak ada mekanisme penguncian aplikasi maupun proteksi integritas data keuangan lokal.
4. **Risiko Salah Penggunaan Prefix `EXPO_PUBLIC_*` [MEDIUM]:**
   Semua variabel berawalan `EXPO_PUBLIC_` otomatis dibundle ke kode klien dan dapat diekstrak dari APK/JS bundle. Hanya URL proyek dan *anon public key* Supabase (yang dilindungi RLS) yang boleh memakai prefix ini — *service role key* atau secret backend tidak boleh pernah memakai `EXPO_PUBLIC_`.

---

## 6. Documentation Verification Findings (Investigasi Kegagalan Sebelumnya)

### 6.1 Penyebab `verify ID consistency across documentation files` Gagal (`Exited with code 1`)
- **Fakta Log/Perintah:** Pada langkah verifikasi sebelumnya (sebelum percobaan ulang yang sukses), perintah PowerShell berikut dijalankan dengan **tanda kutip ganda (`"..."`)**:
  ```powershell
  Select-String ... -Pattern "^(#{2,3} `OQ-|\| \`(DEC|SPEC)-)"
  ```
- **Akar Masalah:** Di PowerShell, karakter backtick (`` ` ``) di dalam string tanda kutip ganda bertindak sebagai *escape character*:
  - `` `O `` diterjemahkan menjadi `O` biasa.
  - `` \`( `` diterjemahkan menjadi literal `\` diikuti oleh literal `(` yang ter-escape (`\(`), sehingga tanda kurung buka dari grup `(DEC|SPEC)` hilang maknanya sebagai pembuka grup regex, sementara tanda kurung tutup `)` tetap aktif.
  - Akibatnya engine .NET Regex melempar `InvalidRegex: parsing "^(#{2,3} OQ-|\| \(DEC|SPEC)-)" - Too many )'s.` dan perintah keluar dengan **exit code 1**.
- **Konfirmasi Perbaikan:** Ketika perintah dijalankan ulang menggunakan **tanda kutip tunggal (`'...'`)**, ekspresi reguler tidak mengalami interpolasi PowerShell dan selesai dengan **exit code 0**.

### 6.2 Audit Konsistensi Isi Ketiga Dokumen (`docs/`)
Pemeriksaan langsung terhadap isi `PROJECT_FOUNDATION.md`, `DECISIONS.md`, dan `OPEN_QUESTIONS.md`:
- **`OPEN_QUESTIONS.md`:** Seluruh `OQ-001` s.d. `OQ-015` (15 item) berstatus `RESOLVED` dan terpetakan tepat 1-ke-1 ke `DEC-007` s.d. `DEC-021`.
- **`DECISIONS.md`:** Seluruh ID berurutan tanpa lompatan atau duplikasi (`DEC-001` s.d. `DEC-021`, serta `SPEC-001` s.d. `SPEC-009`). Pemisahan antara keputusan Final dan `SPEC` yang memerlukan validasi berjalan konsisten.
- **`PROJECT_FOUNDATION.md`:** Konsisten dengan keputusan resmi. **Catatan minor (non-error):** ID `DEC-006` serta `SPEC-002` s.d. `SPEC-008` tidak disebut satu per satu secara eksplisit di dalam tabel `PROJECT_FOUNDATION.md` (hanya dirangkum di Bagian 6 yang merujuk ke `DECISIONS.md`). Hal ini tidak menimbulkan konflik atau kesalahan ID.

---

## 7. Risk Assessment

| ID Risiko | Deskripsi Risiko | Dampak | Probabilitas | Tingkat Risiko |
| :--- | :--- | :--- | :---: | :---: |
| `RISK-01` | Inisialisasi Git tanpa `.gitignore` menyebabkan `.env`, `node_modules/`, dan `.expo/` ikut ter-commit | Kebocoran secret di masa depan & repo membengkak | Tinggi | **CRITICAL / HIGH** |
| `RISK-02` | Penyimpanan token auth & data keuangan di `AsyncStorage` plaintext tanpa enkripsi/PIN | Pelanggaran privasi data finansial (`DEC-021`) & kehilangan data | Tinggi | **HIGH** |
| `RISK-03` | Menggunakan kembali pola ID `Date.now()` atau blob JSON tunggal untuk skenario *local-first + cloud sync* | Tabrakan ID, duplikasi transaksi, dan konflik sync tidak terkelola | Tinggi | **HIGH** |
| `RISK-04` | Ketidaksesuaian dependency di root `package.json` (Expo 58 + React 19 + `@react-navigation` v6) tanpa evaluasi teknis terlebih dahulu | Build Android/iOS/Web gagal atau bug runtime | Sedang–Tinggi | **HIGH** |
| `RISK-05` | Menghapus folder `monera/` atau file root sebelum backup resmi dibuat | Hilangnya artefak referensi yang mungkin masih dibutuhkan | Sedang | **MEDIUM** |
| `RISK-06` | `app.json` belum menyertakan `ios` dalam `platforms` serta belum ada desain token/HEX resmi | Keterlambatan kompatibilitas iOS (`DEC-017`) & inkonsistensi UI | Sedang | **MEDIUM** |

---

## 8. Recommended Rebuild Strategy

Bagian berikut merupakan **rekomendasi arsitektur** (belum dieksekusi, menunggu persetujuan Project Owner):

### 8.1 File yang Dapat Dijadikan Referensi Konsep (Setelah Audit)
Karena `DEC-007` menetapkan *Full Rebuild* dari nol dengan TypeScript dan Modular Monolith, **kode JS lama tidak disalin mentah**, melainkan hanya konsep/kontrak berikut yang dirujuk:
1. `src/lib/money.js`: Konsep integer minor unit untuk menghindari error *floating-point* (perlu ditulis ulang dalam TypeScript dengan metadata mata uang untuk kesiapan *multi-currency* `DEC-013`).
2. `src/state/AppContext.js`: Daftar tepat 6 key & label `ASSET_TYPES` (`DEC-011`) serta pola *immutable reversal* untuk pembatalan transaksi.
3. `app/transaksi/tambah.js`: Urutan field pencatatan pengeluaran (`Nominal → Dompet → Deskripsi "Pengeluaran ini untuk apa?" → Kategori → Simpan`), jika alur UX tersebut tetap dipertahankan pada PRD.
4. `src/theme/palettes.js`: Referensi eksploratif warna *mint/teal/gold* sebagai bahan diskusi saat menyusun dokumen resmi Design System (`SPEC-009`).
5. `src/components/mone/MoneMascot.js`: Daftar awal state *mood* Mone (`idle`, `happy`, `saving`, `budgetWarning`, `billReminder`, `achievement`, `celebrate`).

### 8.2 File yang Tidak Diperlukan dalam Rebuild
- Seluruh file screen & komponen `.js` di `app/` dan `src/` (diganti implementasi TypeScript berbasis Modular Monolith).
- `src/state/AppContext.js` (diganti modul terpisah + engine penyimpanan lokal yang layak).
- `src/lib/supabaseClient.js` berbasis `AsyncStorage` (diganti client dengan adapter *secure storage* untuk kredensial).
- `node_modules/`, `package-lock.json`, `.expo/` eksisting (dibangun bersih setelah evaluasi versi Expo SDK & dependency disetujui di `SPEC-002`).
- Subdirektori duplikat `monera/` (tidak digunakan sebagai root maupun sumber kode).

### 8.3 Strategi Backup & Pemisahan / Pengarsipan Folder Duplikat
1. **Tahap Backup Penuh:** Sebelum menghapus atau mereset apa pun, buat arsip terkompresi (mis. `monera-v2-reset-legacy-backup-2026-11-25.zip`) **di luar** folder kerja Git (misalnya di folder arsip lokal Project Owner atau folder terpisah di luar repo), mencakup seluruh isi root saat ini termasuk `monera/` (kecuali `node_modules/` jika ingin hemat ukuran, atau backup penuh utuh + verifikasi checksum).
2. **Tahap Pembersihan Terkendali (Setelah Persetujuan Eksplisit):**
   - Arsipkan/pindahkan isi kode prototipe lama (`app/`, `src/`, `package.json`, `package-lock.json`, `node_modules/`, `.expo/`, `README.md`, `app.json`, `babel.config.js`) dan folder `monera/` keluar dari root setelah backup terverifikasi.
   - Pertahankan `docs/` (dan `.env` lokal setelah dipastikan masuk `.gitignore`, atau buat ulang `.env` bersih dari `.env.example`).

### 8.4 Rekomendasi `.gitignore`
Sebelum `git init`, siapkan `.gitignore` yang minimal mencakup:
- Secrets & Env: `.env`, `.env.*` (kecuali `!.env.example`), `*.pem`, `*.p8`, `*.p12`, `*.key`, `*.jks`, `*.keystore`, `google-services.json`, `GoogleService-Info.plist`
- Dependencies & Expo/RN Cache: `node_modules/`, `.expo/`, `.expo-shared/`, `dist/`, `web-build/`, `*.tsbuildinfo`
- Native build outputs (jika menggunakan Expo CNG): `android/`, `ios/`, `*.apk`, `*.aab`, `*.ipa`
- Logs & OS/IDE files: `npm-debug.*`, `yarn-debug.*`, `yarn-error.*`, `.DS_Store`, `Thumbs.db`
- Backup lokal (jika diletakkan sementara di sekitar proyek): `*.zip`, `*.tar.gz`, `legacy-backup/`

### 8.5 Rencana Git Initialization
1. Pastikan backup selesai dan file lama yang tidak dipakai sudah dipisahkan (dengan persetujuan Project Owner).
2. Buat `.gitignore` terlebih dahulu di root.
3. Verifikasi `.env` tidak akan terlacak (`git status` / dry-run check).
4. Jalankan `git init -b main` di `c:\Users\Hype\Downloads\monera-v2-reset`.
5. Lakukan *initial commit* yang bersih hanya berisi fondasi dokumentasi (`docs/`), `.gitignore`, `.env.example`, dan konfigurasi dasar yang disetujui.
6. Seluruh pekerjaan lanjutan dilakukan melalui *feature branches* (mis. `docs/architecture-spec`, `chore/expo-ts-bootstrap`) menuju `main`.

### 8.6 Risiko Teknis yang Perlu Diselesaikan Sebelum Implementasi (`SPEC-002` – `SPEC-007`)
1. **Validasi Versi Expo SDK:** Evaluasi apakah target rebuild memakai Expo SDK stabil terbaru atau versi LTS tertentu yang teruji penuh untuk Android, iOS, Web, SQLite lokal, dan SecureStore.
2. **Pemilihan Engine Local-First:** Memutuskan engine database lokal (mis. `expo-sqlite` + migration/query layer vs engine sync lokal) yang mendukung transaksi atomik, skema relasional, dan kompatibilitas Web.
3. **Desain ID & Anti-Duplikasi:** Menetapkan UUIDv4/UUIDv7/ULID dan *idempotency key* di klien & PostgreSQL sejak awal.
4. **Arsitektur Secure Storage:** Menentukan penyimpanan kredensial aman lintas Android/iOS (`expo-secure-store`) dan strategi aman yang setara untuk Web pendamping.

---

## 9. Proposed Final Workspace Structure (Target Rebuild)

Struktur berikut diusulkan sebagai target *Modular Monolith* pada root `c:\Users\Hype\Downloads\monera-v2-reset` (detail akhir akan difinalkan pada dokumen spesifikasi arsitektur `SPEC-003`):

```text
monera-v2-reset/
├── .gitignore
├── .env.example
├── .env                         # Lokal saja (tidak pernah di-commit)
├── app.json / app.config.ts
├── package.json
├── tsconfig.json
├── eas.json
├── docs/                        # Dokumentasi fondasi, keputusan, audit & spesifikasi
│   ├── PROJECT_FOUNDATION.md
│   ├── DECISIONS.md
│   ├── OPEN_QUESTIONS.md
│   └── WORKSPACE_AUDIT.md
├── assets/                      # Aset resmi Mone 2.5D Cute Glossy (dikoreksi dari "3D glossy"), ikon, splash, fonts
├── app/                         # Lapisan routing tipis (Expo Router)
├── src/
│   ├── core/                    # Event bus terstruktur, error isolation, logger, money, config
│   ├── shared/                  # Design system tokens, UI primitives, i18n, formatting
│   ├── infrastructure/          # Local DB/SQLite, SecureStore, PIN/Biometric, Supabase client, Sync engine
│   └── modules/                 # Independent domain modules (Modular Monolith)
│       ├── onboarding/
│       ├── auth/
│       ├── dashboard/
│       ├── assets-studio/       # 6 tipe aset resmi (Dompet, Bisnis & POS, CC & PayLater, Saving Jar, Utang Piutang, Investasi)
│       ├── transactions/
│       ├── categories/
│       ├── budgeting/
│       ├── saving-jar/
│       ├── debt-credit/
│       ├── credit-paylater/
│       ├── payment-scheduling/
│       ├── analytics/
│       ├── mone-gamification/
│       └── data-portability/    # CSV/JSON export, backup/restore, account & data deletion
├── supabase/                    # Migrations SQL, RLS policies, schema docs
└── tests/                       # Unit, integration, dan E2E tests
```

---

## 10. Action Plan (Menunggu Persetujuan Project Owner)

Urutan langkah aman menuju implementasi:
1. **[Gerbang 1 — Persetujuan Cleanup & Backup]:** Project Owner menyetujui pembuatan backup penuh workspace lama serta pemisahan/pengarsipan kode prototipe root dan folder duplikat `monera/`.
2. **[Gerbang 2 — Setup `.gitignore` & `git init`]:** Membuat `.gitignore` aman dan menginisialisasi branch `main` (tanpa kode aplikasi terlebih dahulu).
3. **[Gerbang 3 — Evaluasi Teknis & Spesifikasi (`SPEC-002` s.d. `SPEC-007`)]:** Menyusun dokumen evaluasi kompatibilitas stack (Expo SDK, TypeScript, Android/iOS/Web), arsitektur *Modular Monolith*, desain *local-first + sync*, serta skema Supabase + RLS + keamanan.
4. **[Gerbang 4 — PRD & Design System (`SPEC-008`, `SPEC-009`)]:** Menyusun spesifikasi produk 10 modul MVP + gamifikasi Mone dan dokumen Design System (nilai HEX resmi *mint/teal*, token UI, daftar aset 2.5D Cute Glossy Mone).
5. **[Gerbang 5 — Bootstrap Proyek Bersih]:** Setelah seluruh gerbang disetujui, barulah instalasi dependency dan penulisan kode tahap awal dimulai di *feature branch*.
