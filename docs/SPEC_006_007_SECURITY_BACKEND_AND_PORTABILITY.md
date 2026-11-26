# MONERA — Backend, Security, Privacy & Data Portability (`SPEC-006` & `SPEC-007`)

**Cakupan:** `SPEC-006` (Supabase Auth, RLS & Backend) dan `SPEC-007` (Layered Security, Privacy Monitoring & Data Portability)  
**Tanggal Penyusunan:** 2026-11-26  
**Keputusan Terkait:** `DEC-019`, `DEC-020`, `DEC-021`, `DEC-024`, `DEC-028`

---

## BAGIAN A — `SPEC-006`: Backend Supabase, Auth & Row Level Security (RLS)

### 1. Alur Autentikasi & Transisi Guest (`local`) → Cloud Account

MONERA wajib bisa langsung dipakai tanpa login di perangkat Mobile (*local-first*, `DEC-014`, `DEC-019`), namun mendukung sinkronisasi lintas perangkat saat pengguna membuat/menghubungkan akun Supabase:

1. **Mode Guest Lokal (Default Awal Mobile):**
   - Seluruh data di SQLite ditulis dengan `owner_scope_id = 'local'`.
   - Tidak ada panggilan jaringan yang memblokir pengguna.
2. **Transisi Guest → Login / Register Pertama Kali:**
   - Pengguna memilih *Hubungkan Akun / Backup ke Cloud*.
   - Setelah Supabase Auth mengembalikan `session.user.id` (`userId`):
     - **Skenario A (Akun Cloud Baru / Kosong):** Dalam satu transaksi SQLite lokal, seluruh baris dengan `owner_scope_id = 'local'` dipindahkan menjadi `owner_scope_id = userId`, lalu seluruh data diantrekan ke `sync_outbox` untuk diunggah ke Supabase.
     - **Skenario B (Akun Cloud Sudah Memiliki Data dari Perangkat Lain):** Pengguna diberi dialog konfirmasi eksplisit yang jelas: *"Gabungkan data lokal ke akun cloud"* (mengunggah data `'local'` dengan UUID baru/unik + menarik delta cloud) atau *"Gunakan data cloud saja (arsip/hapus lokal)"* — mencegah pencampuran atau penimpaan data tanpa sepengetahuan pengguna.
3. **Pergantian Akun (*Logout* → Login Akun B):**
   - Logout menghapus token sesi dari `expo-secure-store`, membersihkan cache TanStack Query (`SessionScopeChanged`), dan **tidak** mencampur data milik `userId_A` dengan `userId_B` karena setiap query SQLite wajib memfilter `WHERE owner_scope_id = :activeScopeId`.

### 2. Kebijakan Row Level Security (RLS) Wajib di PostgreSQL

Setiap tabel pengguna di skema `public` PostgreSQL **wajib** mengaktifkan RLS dan menolak seluruh akses anonim:

```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;

CREATE POLICY "<table_name>_owner_isolation"
ON public.<table_name>
FOR ALL
TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);
```

- **Aturan Keras:**
  - Tidak ada policy `USING (true)` pada tabel finansial.
  - Seluruh RPC sinkronisasi (`sync_push_mutations`, `sync_pull_delta`) memakai `SECURITY INVOKER` (atau memverifikasi `auth.uid()` secara eksplisit jika `SECURITY DEFINER`) agar tidak pernah melewati batas isolasi pengguna.
  - Foreign key lintas tabel di RPC wajib memverifikasi bahwa `asset_id` dan `category_id` yang direferensikan juga milik `auth.uid()`.

### 3. Supabase Storage, Migrasi Server & Backup Server
- **Supabase Storage (jika digunakan pasca-awal untuk avatar/ekspor terenkripsi):** Bucket bersifat **private**, akses hanya melalui *Signed URL* berdurasi pendek dengan policy `bucket_id = 'user-backups' AND (storage.foldername(name))[1] = auth.uid()::text`.
- **Migrasi Database Server:** Dikelola lewat **Supabase CLI migrations** (`supabase/migrations/*.sql`) yang ditinjau sebelum *apply* ke produksi.
- **Backup Server (`DEC-020`):** Memanfaatkan backup harian otomatis Supabase (serta mengaktifkan *Point-in-Time Recovery / PITR* saat migrasi ke Pro Tier pada fase pertumbuhan pengguna).

---

## BAGIAN B — `SPEC-007`: Keamanan, Privasi & Portabilitas Data

### 1. Layered Security & Batas Perlindungan Realistis (`DEC-024`)

Sesuai persetujuan **TQ-003 / DEC-024**, MONERA menerapkan **Layered Security** tanpa SQLCipher di MVP:

| Lapisan | Implementasi Mobile (Android/iOS) | Implementasi Web (Cloud-First) |
| :--- | :--- | :--- |
| **Credential & Secret Storage** | **`expo-secure-store`** (Android Keystore / iOS Keychain) untuk Supabase refresh/access token dan PIN verifier. **Dilarang** memakai `AsyncStorage`. | Sesi browser dikelola Supabase Auth (`sessionStorage` / adapter memori atau token berumur pendek yang dikelola SDK); **dilarang keras** menyimpan PIN atau data finansial mentah di `localStorage` (`AUD-05`). |
| **PIN Protection** | PIN 6 digit di-hash menggunakan salt unik per perangkat (`PBKDF2-SHA256` / iterasi kuat via `expo-crypto`) sebelum disimpan di `expo-secure-store`. | Mengandalkan proteksi akun Supabase Auth (password/OTP/session timeout). |
| **Rate Limiting & Lockout** | Maks **5 kali percobaan PIN salah** → lockout bertingkat (`30 detik`, `2 menit`, `15 menit`), dicatat timestamp-nya di `SecureStore` agar tidak bisa di-bypass dengan restart app. | Rate limit auth bawaan Supabase + proteksi brute-force endpoint. |
| **Biometric Lock** | **`expo-local-authentication`** (Fingerprint/FaceID/TouchID) sebagai pembuka kunci cepat setelah PIN dikonfigurasi; fallback otomatis ke PIN jika sensor gagal/tidak tersedia. | Opsional WebAuthn di fase lanjutan; fallback ke login akun. |
| **OS Storage & Backup Control** | Enkripsi OS bawaan (Android 10+ FBE & iOS Data Protection) + **`android:allowBackup="false"`** pada konfigurasi native Android agar file `.db` tidak otomatis diunggah ke Google Drive. | Tidak ada penyimpanan SQLite lokal di browser pada MVP. |
| **Komunikasi Jaringan** | Wajib **HTTPS/TLS** ke seluruh endpoint Supabase & Sentry. | Wajib **HTTPS** via Cloudflare Pages & Supabase. |

#### Dokumentasi Realistis Batas Perlindungan Keamanan (`DEC-024`)
1. **Perangkat *Rooted* / *Jailbroken*:** Karena SQLCipher belum diaktifkan pada MVP (`DEC-024`), aplikasi sandbox dan enkripsi OS **tidak melindungi** file `.db` dari penyerang yang memiliki akses fisik *root* penuh pada perangkat yang telah dibuka paksa. Batas ini didokumentasikan secara jujur, dan arsitektur `DatabasePort` disiapkan agar SQLCipher dapat ditambahkan pasca-MVP bila diperlukan (disertai skema *key-recovery*).
2. **Konsekuensi `android:allowBackup="false"` pada Migrasi Perangkat:** Saat pengguna berganti ponsel Android atau *uninstall* aplikasi, data lokal tidak dipulihkan melalui Google Auto Backup. Pemulihan dan migrasi data resmi MONERA dilakukan melalui **Cloud Sync (akun Supabase)** atau **ekspor/impor manual file CSV/JSON**.

### 2. Privasi Monitoring & Kebijakan Sentry (`DEC-028`)

| Komponen Monitoring | Status | Aturan Privasi Keras (Tidak Dapat Dikompromikan) |
| :--- | :--- | :--- |
| **Error Boundary + Structured Local Logger** | **Wajib sejak MVP** | Log lokal hanya menyimpan `error_code`, `module_name`, dan *stack trace*; nilai nominal, deskripsi, dan nama dompet wajib diganti `[REDACTED]`. |
| **Play Vitals (Android) & App Store Connect / Xcode Organizer (iOS)** | **Wajib sejak rilis** | Crash/ANR native bawaan OS tanpa payload data bisnis pengguna. |
| **Sentry React Native** | **Opsional saat Dev; Wajib Evaluasi & Siapkan Sebelum Rilis Publik** | 1. **`enableSessionReplay: false`** permanen.<br>2. **`sendDefaultPii: false`** permanen.<br>3. Hook **`beforeSend`** wajib menghapus field `user.email`, `user.ip_address`, breadcrumbs input form, serta memblokir pola angka/payload yang mengandung `amount_minor`, `note`, `walletName`, dan token.<br>4. Pesan `Error` di kode dilarang menginterpolasi input pengguna. |

### 3. Portabilitas Data: Ekspor/Impor CSV & JSON, Backup/Restore, & Account Deletion (`DEC-021`)

#### A. Format Ekspor JSON Lengkap (Lossless Backup/Restore)
Digunakan untuk *full backup & restore* manual antar perangkat (bahkan tanpa akun cloud):
```json
{
  "schema_version": "monera.backup.v1",
  "exported_at": "2026-11-26T23:00:00Z",
  "app_version": "1.0.0",
  "currency_default": "IDR",
  "payload": {
    "assets": [],
    "categories": [],
    "transactions": [],
    "budgets": [],
    "saving_jars": [],
    "debts_credits": [],
    "payment_schedules": [],
    "gamification_state": {}
  },
  "checksum_sha256": "..."
}
```
- **Validasi Impor / Restore:** Memverifikasi `schema_version`, integritas `checksum_sha256`, tipe enum 6 aset tetap, dan format `amount_minor` integer sebelum menulis ke SQLite dalam **satu transaksi atomik** (jika satu baris korup, seluruh restore di-rollback agar data lama tidak rusak).

#### B. Format Ekspor CSV (Ramah Excel / Google Sheets)
Menggunakan UTF-8 with BOM (`\uFEFF`) agar terbaca rapi di Microsoft Excel Indonesia, dengan kolom baku:
`transaction_id,occurred_at,tx_kind,asset_type,asset_name,counterparty_asset_name,category_name,amount_minor,currency_code,status,reverses_tx_id,note`

#### C. Alur *Data Deletion* & *Account Deletion* End-to-End
1. **Hapus Data Lokal (*Reset Local Data*):** Membutuhkan verifikasi PIN/biometrik → menghapus seluruh baris milik `owner_scope_id` di SQLite, menghapus kunci PIN lokal di `SecureStore`, dan mereset cache TanStack Query + Zustand.
2. **Hapus Akun & Seluruh Data Cloud (*Account Deletion*):** Membutuhkan konfirmasi ulang autentikasi (PIN/password) → memanggil Supabase Edge Function / RPC terautentikasi yang menghapus seluruh baris pengguna di PostgreSQL, file di Supabase Storage (jika ada), lalu memanggil `auth.admin.deleteUser(uid)` di server, diikuti pembersihan total data lokal dan `SecureStore` di perangkat.

### 4. Acceptance Criteria `SPEC-006` & `SPEC-007`
- [ ] Uji RLS membuktikan user B mendapat `0 rows` / `403` saat mengakses record user A pada seluruh tabel.
- [ ] Uji keamanan memastikan `AsyncStorage` tidak dipakai untuk token/PIN, dan `android:allowBackup="false"` tercantum di konfigurasi Android build.
- [ ] Uji lockout PIN membuktikan percobaan ke-6 diblokir selama 30 detik meskipun aplikasi ditutup dan dibuka ulang.
- [ ] Uji `beforeSend` Sentry membuktikan payload dummy berisi nominal, deskripsi, dan email tersaring menjadi `[REDACTED]` sebelum terkirim.
- [ ] Uji round-trip ekspor JSON → hapus lokal → impor JSON menghasilkan jumlah transaksi dan saldo identik 100%.
