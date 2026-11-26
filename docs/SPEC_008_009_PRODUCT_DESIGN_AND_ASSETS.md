# MONERA — Product PRD, Gamification, Design System & Visual Assets (`SPEC-008` & `SPEC-009`)

**Cakupan:** `SPEC-008` (PRD 10 Modul MVP, Onboarding & Gamifikasi Mone) dan `SPEC-009` (Design System, Aksesibilitas & Pipeline Aset `2.5D Cute Glossy` Mone)  
**Tanggal Penyusunan:** 2026-11-26  
**Keputusan Terkait:** `DEC-001`–`DEC-005`, `DEC-010`–`DEC-016`, `DEC-029`

---

## BAGIAN A — `SPEC-008`: PRD 10 Modul MVP, Onboarding & Gamifikasi Mone

### 1. Spesifikasi 10 Modul MVP (`DEC-011`)

| # | Modul | Kapabilitas Inti MVP | Aturan Bisnis & Acceptance Criteria Kunci |
| :-: | :--- | :--- | :--- |
| 1 | **Dashboard Keuangan** | Ringkasan total kekayaan bersih (*net worth*), ringkasan arus kas bulan berjalan (pemasukan vs pengeluaran), daftar akun utama, pengingat tagihan terdekat, tombol cepat `+ Catat Transaksi`, dan sapaan kontekstual Mone. | Memuat ringkasan dalam `<= 50 ms` dari SQLite terindeks; widget gagal terisolasi oleh `ModuleErrorBoundary`. |
| 2 | **Asset Studio & Manajemen Dompet** | CRUD seluruh **6 jenis aset tetap** (`Dompet`, `Bisnis & POS`, `Kartu Kredit & PayLater`, `Saving Jar`, `Utang Piutang`, `Aset Investasi`), arsip aset, penyesuaian saldo eksplisit (*adjustment transaction*). | **Terkunci tepat 6 tipe aset**; tombol `+ Tambah Jenis Aset Kustom` dilarang ada. Bisnis & POS serta Aset Investasi tampil dengan fungsionalitas dasar di MVP dan siap dikembangkan penuh pasca-MVP. |
| 3 | **Pencatatan Transaksi** | Catat Pemasukan, Pengeluaran, Transfer antar-aset, pencarian/filter riwayat, serta pembatalan transaksi (*reversal*). | Anti-double-submit (`idempotency_key`), parser input nominal lokal Indonesia (`50.000`), tidak ada penghapusan fisik ledger (koreksi lewat *reversal*). |
| 4 | **Kategori Transaksi** | Daftar kategori default Indonesia (Makan & Minum, Transportasi, Belanja, Tagihan, Gaji, Bonus, dll.) + tambah/edit/arsip kategori kustom transaksi. | Kategori terpisah per jenis (`INCOME` / `EXPENSE`); kategori yang sudah dipakai transaksi hanya bisa diarsipkan, bukan dihapus keras. |
| 5 | **Budgeting** | Atur batas anggaran bulanan per kategori, indikator progress visual (`aman < 75%`, `waspada 75–99%`, `terlampaui >= 100%`). | Dihitung real-time dari transaksi `POSTED` bulan berjalan; peringatan bersifat informatif, tidak memblokir pengguna mencatat pengeluaran nyata. |
| 6 | **Saving Jar** | Buat celengan target (mis. Dana Darurat, Laptop Baru), setor/tarik dana dari `Dompet`. | Setoran ke Saving Jar dicatat sebagai `TRANSFER` agar tidak mendistorsi laporan pengeluaran bulanan. |
| 7 | **Debt & Credit** | Catat utang (*payable*) dan piutang (*receivable*), nama pihak, tenggat, dan cicilan parsial/lunas. | Setiap pembayaran cicilan opsional membuat transaksi tertaut pada dompet sumber/penerima agar saldo tetap sinkron. |
| 8 | **Kartu Kredit & PayLater** | Kelola limit kredit, total pemakaian berjalan, tanggal cetak tagihan (*billing day*), jatuh tempo (*due day*), dan catat bayar tagihan. | Transaksi belanja menggunakan kartu/PayLater mengurangi sisa limit; pelunasan tagihan dari dompet memulihkan limit tanpa terhitung ganda sebagai pengeluaran baru. |
| 9 | **Payment Scheduling** | Jadwal tagihan rutin (sekali, mingguan, bulanan, tahunan), daftar jatuh tempo mendatang, dan konfirmasi bayar 1-ketuk menjadi transaksi nyata. | Tidak membuat transaksi fiktif otomatis tanpa aksi/konfirmasi pengguna; mendukung notifikasi pengingat lokal. |
| 10 | **Laporan & Analitik Dasar** | Ringkasan pemasukan vs pengeluaran bulanan, komposisi pengeluaran per kategori, tren arus kas, serta ekspor CSV/JSON. | Menggunakan agregasi SQL terindeks; mendukung tampilan ringkas bahkan pada layar sempit dan mode gelap. |

### 1A. Peta Navigasi Modul & Standar State Layar (`AUD-06`)
- **Bottom Tabs (`app/(tabs)/`):** (1) `Dashboard`, (2) `Transaksi`, (3) `Aset` (Asset Studio — 6 tipe aset), (4) `Anggaran` (Budgeting + Saving Jar), (5) `Lainnya` (Debt & Credit, Kartu Kredit/PayLater, Payment Scheduling, Laporan, Gamifikasi, Pengaturan).
- **Modal / Stack Routes:** Form `+ Catat Transaksi`, detail/reversal transaksi, ekspor/impor CSV/JSON, pengaturan PIN/biometrik, serta shell awal `Bisnis & POS` dan `Aset Investasi` di dalam Asset Studio.
- **Standar State per Layar:** Setiap layar modul wajib menangani **Loading** (skeleton ringan), **Empty** (ilustrasi Mone + CTA ramah), **Error** (pesan aman + tombol coba lagi via `ModuleErrorBoundary`), dan **Success**.

### 2. Alur *Skippable Guided Onboarding* (`DEC-014`)
1. **Layar 1 — Selamat Datang:** Pengenalan MONERA (*A New Era of Finance*) & maskot **Mone** (2.5D Cute Glossy). Tersedia tombol **`Lewati (Skip)`** yang jelas di pojok kanan atas pada setiap langkah.
2. **Layar 2 — Dompet Pertama (Opsional):** Pengguna diajak membuat dompet awal (mis. "Tunai" atau "Rekening Utama") dan saldo awal, atau melewati untuk menggunakan dompet default.
3. **Layar 3 — Simulasi Catat Pertama & Keamanan Cepat:** Ajakan opsional mengaktifkan PIN 6 digit / biometrik atau langsung masuk ke Dashboard.
- Jika pengguna memilih `Skip`, aplikasi langsung membuka Dashboard dengan *empty state* yang ramah dipandu Mone.

### 3. Sistem Gamifikasi Mone (Non-Manipulatif) (`DEC-012`)
- **Prinsip Etis Mutlak:** XP, level, streak, dan *achievement* **hanya** diberikan atas kebiasaan pengelolaan keuangan yang sehat — **dilarang** memberi reward atas frekuensi belanja atau mendorong pengeluaran yang tidak perlu.
- **Pemicu XP yang Sah:**
  - Mencatat transaksi harian secara konsisten (*daily check-in / streak* positif).
  - Menetapkan anggaran bulanan pertama.
  - Menyisihkan dana ke Saving Jar.
  - Melunasi utang atau membayar tagihan jadwal tepat waktu.
  - Melakukan backup/ekspor atau menghubungkan akun keamanan.
- **Elemen Gamifikasi Bertahap:** XP & Level pengguna, Lencana (*Achievements*), serta koleksi pose/ekspresi kontekstual Mone (tanpa sistem *gacha*/pay-to-win/dark patterns).
- **Formula XP & Level MVP (`AUD-06`):**
  - Catat transaksi pertama hari ini: `+10 XP` (maks 1x/hari, mencegah spam transaksi fiktif).
  - Buat anggaran bulanan / target Saving Jar: `+25 XP`.
  - Setoran ke Saving Jar / bayar jadwal tagihan tepat waktu / lunasi utang: `+30 XP`.
  - Rumus naik level: `XP_untuk_level(L) = 100 * L` (Level 1 → 2 butuh `100 XP`, Level 2 → 3 butuh `200 XP`, dst.).

---

## BAGIAN B — `SPEC-009`: Design System, Aksesibilitas & Pipeline Aset `2.5D Cute Glossy` Mone

### 1. Identitas Warna Resmi — Mint & Teal (`DEC-016`)

Seluruh nilai warna dirujuk dari token terpusat (`src/shared/theme/tokens.ts`), dilarang melakukan *hardcode* warna di komponen fitur.

| Token Semantik | Light Mode (HEX) | Dark Mode (HEX) | Fungsi & Uji Kontras |
| :--- | :---: | :---: | :--- |
| `brand.primary` (Teal Utama) | `#0D9488` | `#14B8A6` | Tombol aksi utama, indikator aktif, aksen inti |
| `text.onPrimary` (Teks di atas Primary, `AUD-07`) | `#FFFFFF` *(hanya teks bold/besar >= 14pt bold)* / `#0F172A` *(di atas `mintAccent`)* | `#0B1215` *(wajib gelap di atas `#14B8A6` agar kontras `> 6:1` WCAG AA)* | Teks tombol primer |
| `brand.primaryPressed` | `#0F766E` | `#0D9488` | State tekan / hover |
| `brand.mintAccent` | `#5EEAD4` | `#2DD4BF` | Aksen lembut, highlight badge, aksen Mone |
| `brand.mintSoft` | `#CCFBF1` | `#134E4A` | Latar chip aktif, container sorotan halus |
| `bg.canvas` | `#F8FAFC` | `#0B1215` | Latar belakang utama layar |
| `bg.surface` | `#FFFFFF` | `#121E23` | Kartu, bottom sheet, modal |
| `bg.surfaceSubtle` | `#F1F5F9` | `#1A2A30` | Input field, card sekunder |
| `text.primary` | `#0F172A` | `#F1F5F9` | Teks judul & nominal utama (kontras `> 12:1` WCAG AAA) |
| `text.secondary` | `#475569` | `#94A3B8` | Label, subtitle, metadata (kontras `> 4.5:1` WCAG AA) |
| `border.subtle` | `#E2E8F0` | `#243840` | Garis pemisah tipis & outline kartu |
| `semantic.income` | `#059669` | `#34D399` | Pemasukan & status positif |
| `semantic.expense` | `#E11D48` | `#FB7185` | Pengeluaran & peringatan terlampaui |
| `semantic.warning` | `#D97706` | `#FBBF24` | Peringatan mendekati batas anggaran / jatuh tempo |
| `accent.goldCoin` | `#F59E0B` | `#FBBF24` | Aksen koin emas Mone & badge pencapaian |

### 2. Tipografi, Spacing, Radius & Elevasi

- **Font Resmi:** `Plus Jakarta Sans` (`Regular 400`, `Medium 500`, `SemiBold 600`, `Bold 700`) dengan dukungan `tabular-nums` (`fontVariant: ['tabular-nums']`) wajib pada seluruh angka nominal agar kolom angka sejajar rapi.
- **Skala Tipografi:**
  - `display`: `28px / 34px` Bold (saldo utama Dashboard)
  - `h1`: `22px / 28px` Bold (judul halaman)
  - `h2`: `18px / 24px` SemiBold (judul seksi/kartu)
  - `body`: `15px / 22px` Regular/Medium
  - `caption`: `12px / 16px` Medium (label waktu/kategori)
- **Skala Spacing (Kelipatan 4px):** `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `2xl: 32`.
- **Border Radius:** `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `pill: 9999`.
- **Elevasi & Nuansa UI:** Permukaan kartu bersih dengan border halus 1px dan bayangan sangat lembut (*soft subtle elevation*), menghindari *heavy drop-shadow* berlapis yang memperlambat rendering Android *entry-level*.

### 3. Standar Aksesibilitas (WCAG AA & Mobile Ergonomics)
1. **Ukuran Sentuh Minimum:** Seluruh tombol, tab, dan baris interaktif minimal **`48 × 48 dp`**.
2. **Kontras Warna:** Teks normal minimal rasio **`4.5:1`**, teks besar/ikon aktif minimal **`3:1`** di Light & Dark Mode.
3. **Screen Reader (TalkBack / VoiceOver):** Setiap elemen interaktif wajib memiliki `accessibilityLabel` dan `accessibilityRole` deskriptif (mis. nominal dibacakan lengkap *"Pengeluaran lima puluh ribu rupiah"*).
4. **Dynamic Font Scaling:** Layout wajib tahan terhadap pembesaran font sistem hingga `1.3x` tanpa memotong teks nominal penting.
5. **Reduced Motion:** Menghormati `AccessibilityInfo.isReduceMotionEnabled()` — menonaktifkan animasi Lottie/transisi berlebih bila pengguna mengaktifkan *reduce motion*.

### 4. Pipeline Aset Visual `2.5D Cute Glossy` Mone & Ikon UI (`DEC-005`, `DEC-015`, `DEC-029`)

#### Pemisahan Penerapan yang Wajib Dipatuhi
- **Mone Logo & Mone Mascot:** Bergaya **2.5D Cute Glossy** (*dimensional illustration* dengan volume & shading lembut, efek glossy secukupnya, kucing putih beraksen mint & teal membawa koin emas, logo tanpa tulisan `MONERA`). **Bukan** *full 3D character rendering*.
- **Application UI:** Bersih, modern, ringan; ikon navigasi/aksi memakai vektor **`lucide-react-native`**; elemen dimensional hanya selektif (mis. kartu milestone atau lencana tertentu).

#### Daftar Aset Mone (Wajib Pra-MVP vs Placeholder Selama Development)

| Aset | Format Target | Batas Ukuran | Status Selama Dev | Status Sebelum Rilis MVP |
| :--- | :--- | :---: | :--- | :--- |
| **App Icon & Adaptive Icon Android** | PNG/WebP (`1024×1024` / `512×512` foreground+bg) | `<= 150 KB` | Placeholder diperbolehkan | **WAJIB TERSEDIA** (`DEC-029`) |
| **Splash Screen Mone** | WebP / PNG transparan | `<= 150 KB` | Placeholder diperbolehkan | **WAJIB TERSEDIA** (`DEC-029`) |
| **Mone Pose Dasar (3–5 pose):** *Welcome/Wave*, *Empty State/Curious*, *Happy/Coin*, *Budget Reminder* | **WebP** transparan (`@2x`/`@3x` di-render via `expo-image`) | `<= 80 KB` / pose | Placeholder SVG/geometris diperbolehkan | **WAJIB TERSEDIA** (`DEC-029`) |
| **Animasi Mone (Onboarding/Achievement)** | **Lottie JSON** (opsional & selektif) | `<= 60 KB` / animasi | Tidak wajib; fallback ke pose WebP statis + `reanimated` halus | **Opsional** (boleh menyusul pasca-MVP bila ilustrator belum siap) |

### 5. Acceptance Criteria `SPEC-008` & `SPEC-009`
- [ ] Seluruh 10 modul MVP memiliki spesifikasi alur, error state, dan empty state dengan panduan Mone non-manipulatif.
- [ ] Tidak ada opsi pembuatan kategori aset ke-7 di seluruh alur Asset Studio.
- [ ] Audit kontras Light & Dark mode memverifikasi seluruh pasangan `text/*` di atas `bg/*` memenuhi rasio minimum `4.5:1`.
- [ ] Seluruh aset raster Mone menggunakan WebP via `expo-image` dengan total aset per layar `<= 200 KB`, serta nol komponen Lottie di dalam `FlatList`/`FlashList`.
