# MONERA — Project Foundation

**Status Fase:** Fondasi Produk & Arsitektur Disetujui — Menuju Tahap Audit, Evaluasi Teknis & Spesifikasi  
**Tanggal Pembaruan:** 2026-11-25  
**Lokasi Workspace Utama:** `c:\Users\Hype\Downloads\monera-v2-reset`

---

## 1. Identitas & Visi Produk

| Atribut | Ketetapan Resmi | Referensi |
| :--- | :--- | :--- |
| **Nama Aplikasi** | MONERA | `DEC-001` |
| **Filosofi Nama** | *Money + Era* | `DEC-001` |
| **Tagline** | *A New Era of Finance* | `DEC-002` |
| **Jenis Aplikasi** | Personal Finance Management | `DEC-003` |
| **Target Pengguna Awal** | Pengguna individu di Indonesia (mahasiswa, pekerja, masyarakat umum); ramah pemula namun cukup dalam untuk kebutuhan kompleks | `DEC-010` |
| **Fokus Rilis Pertama** | Mata uang **IDR** & **Bahasa Indonesia** (dirancang *extensible* untuk *multi-currency* dan *multi-language*) | `DEC-013` |

---

## 2. Identitas Visual, Maskot & Design System

| Aspek | Ketetapan Resmi | Referensi |
| :--- | :--- | :--- |
| **Maskot Resmi** | **Mone** — kucing putih dengan aksen *mint* dan *teal* yang membawa koin emas | `DEC-004`, `DEC-015` |
| **Arah Visual Resmi Mone** | **2.5D Cute Glossy** — *dimensional illustration* dengan volume dan *shading* lembut, efek *glossy* secukupnya, bentuk *cute/rounded/approachable*, pencahayaan & bayangan lembut, tampilan premium-modern-bersih; **bukan** *full 3D character rendering* *(dikoreksi dari penyebutan awal "3D cute glossy")* | `DEC-005`, `DEC-015` |
| **Konsep Logo Aplikasi** | **Mone** sebagai ikon utama aplikasi **tanpa tulisan MONERA**, menggunakan pendekatan ilustrasi **2.5D Cute Glossy** | `DEC-005` |
| **Aset Mone Mascot** | Diproduksi khusus untuk MONERA dengan berbagai pose dan ekspresi, menjaga konsistensi proporsi, warna, bentuk, dan karakter Mone | `DEC-015` |
| **Pendekatan Application UI** | Tidak wajib menggunakan visual 2.5D di seluruh antarmuka; mengutamakan UI yang *clean*, premium, modern, ringan, dan mudah digunakan, dengan elemen dimensional digunakan secara selektif tanpa membebani rendering | `DEC-015`, `DEC-016` |
| **Palet & Tema** | Identitas visual utama *mint* dan *teal*; wajib mendukung *light mode* dan *dark mode* | `DEC-016` |
| **Sistem Desain** | *Design tokens* terpusat, *typography system*, *spacing system*, *radius & elevation system*, konsistensi UI, *accessibility*, dan *responsive layout* *(nilai HEX & detail desain disahkan melalui dokumen desain tersendiri)* | `DEC-016`, `SPEC-009` |

---

## 3. Ruang Lingkup Produk & Pengalaman Pengguna

### 3.1 Cakupan MVP (`DEC-011`)
Rilis MVP mencakup 10 kapabilitas inti:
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

**Pengembangan bertahap:** **Bisnis & POS** serta **Aset Investasi** merupakan bagian resmi produk dan Asset Studio, namun pengembangan fungsional lengkapnya dilakukan bertahap setelah fondasi transaksi dan keuangan stabil.

### 3.2 Batasan Ketat Jenis Aset (`DEC-011`)
MONERA memiliki tepat **6 jenis aset resmi yang tidak boleh berubah**, dan **tidak boleh** ada kategori aset kustom di luar daftar ini:
1. Dompet
2. Bisnis & POS
3. Kartu Kredit & PayLater
4. Saving Jar
5. Utang Piutang
6. Aset Investasi

### 3.3 Onboarding & Peran Maskot Mone (`DEC-012`, `DEC-014`)
- **Guided Onboarding (Skippable):** Pengenalan MONERA & Mone, pengaturan awal, pembuatan dompet pertama, pengenalan pencatatan transaksi, dan pengenalan fitur utama secara kontekstual. Pengguna tidak dipaksa menyelesaikannya sebelum memakai aplikasi.
- **Peran Mone & Gamifikasi:** *Onboarding guide*, *contextual assistant*, *empty states*, *feedback* & *micro-interactions*, *achievement*, XP & level, serta koleksi/gamifikasi bertahap. Gamifikasi dilarang mendorong pengeluaran yang tidak diperlukan atau memanipulasi perilaku finansial pengguna.

---

## 4. Fondasi Arsitektur Teknis, Data & Keamanan

### 4.1 Prioritas Platform & Stack Resmi (`DEC-017`, `DEC-018`)
- **Prioritas Platform:** (1) Android (rilis pertama), (2) iOS (berikutnya), (3) Web (pendamping).
- **Tech Stack Resmi:** React Native, Expo, TypeScript, Expo Router, Supabase (kandidat backend resmi).
- **Gaya Arsitektur:** **Modular Monolith Architecture** dengan prinsip:
  - *Independent modules* & *centralized data ownership*
  - *Hybrid API dan event-based communication* & *structured events*
  - *Dependency contracts* & *orchestrated cross-module workflows*
  - *Fault isolation*, *least-privilege access*, dan *extensibility*

### 4.2 Penyimpanan Data, Sinkronisasi & Backend (`DEC-019`, `DEC-020`)
- **Model Data:** **Local-first dengan cloud synchronization opsional** — aplikasi tetap berjalan tanpa internet, sinkronisasi lintas perangkat tersedia via akun, perubahan offline tersinkronisasi aman, konflik ditangani eksplisit, serta anti-duplikasi transaksi saat *retry*/sinkronisasi berulang.
- **Fondasi Backend (Supabase):** PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS), dan isolasi data per pengguna. Credentials/secrets dilarang masuk ke source code.

### 4.3 Keamanan, Privasi & Portabilitas Data (`DEC-021`)
Privasi data finansial adalah prioritas utama. Kapabilitas wajib mencakup:
- Proteksi PIN & autentikasi biometrik (jika didukung perangkat)
- *Secure local credential storage* & komunikasi jaringan terenkripsi
- Isolasi data, RLS, validasi input, dan proteksi manipulasi data
- Ekspor CSV & JSON, *backup & restore*, *account deletion*, dan *data deletion* sesuai permintaan pengguna

---

## 5. Status Workspace & Arah Rebuild (`DEC-007`, `DEC-008`, `DEC-009`)

1. **Full Rebuild:** MONERA dibangun ulang dari nol. Codebase React Native + Expo (`monera` v2.0.0, JavaScript) yang ditemukan di root workspace bukan fondasi resmi yang wajib dipertahankan dan hanya boleh dijadikan referensi setelah diaudit.
2. **Lokasi Kerja & Folder Duplikat:** Root `c:\Users\Hype\Downloads\monera-v2-reset` tetap menjadi lokasi kerja utama. Folder bersarang `monera/` tidak digunakan sebagai root project, namun **tidak boleh dihapus atau diarsipkan** sebelum pemeriksaan isi, backup, dan persetujuan eksplisit Project Owner.
3. **Version Control (Git):** Belum ada `.git` di root workspace saat ini. Git wajib diinisialisasi sebelum pengembangan dimulai dengan branch `main`, *feature branches*, commit terstruktur, `.gitignore` aman, dan proteksi penuh terhadap secrets/credentials.

---

## 6. Peta Dokumen & Batas Tahap Saat Ini

| Dokumen | Status & Peran |
| :--- | :--- |
| [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md) | Ringkasan fondasi produk, branding, arsitektur, dan status workspace pasca-penyelesaian seluruh Open Questions. |
| [DECISIONS.md](./DECISIONS.md) | Log resmi `DEC-001` s.d. `DEC-021` (Final) serta pemisahan item `SPEC-001` s.d. `SPEC-009` yang masih memerlukan spesifikasi dan validasi teknis. |
| [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) | Arsip lengkap `OQ-001` s.d. `OQ-015` yang seluruhnya berstatus **RESOLVED**. |

**Gerbang Menuju Implementasi:**  
Persetujuan atas keputusan tingkat produk dan arsitektur di atas **belum** mengizinkan penulisan kode aplikasi, instalasi dependency, perubahan konfigurasi, penghapusan file lama, ataupun pembuatan database. Sebelum implementasi dimulai, tim harus menyelesaikan tahap **audit workspace, evaluasi teknis stack & kompatibilitas, spesifikasi arsitektur/database/keamanan, dan spesifikasi design system** untuk disetujui Project Owner.
