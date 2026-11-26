# MONERA — Master Blueprint & Operational Architecture (Stage 5)

**Tahap:** Stage 5 — Master Blueprint & Technical Specifications  
**Tanggal Penyusunan:** 2026-11-26  
**Status Dokumen:** **SPECIFIED — READY FOR ARCHITECTURAL REVIEW**  
**Fondasi Keputusan Resmi:** `DEC-001` s.d. `DEC-030` ([DECISIONS.md](./DECISIONS.md))

---

## 1. Ringkasan Eksekutif

**MONERA** (*Money + Era — A New Era of Finance*) adalah aplikasi **Personal Finance Management** lintas platform dengan prioritas rilis **Android → iOS → Web** (`DEC-017`). Proyek ini dibangun ulang dari nol (*full rebuild*, `DEC-007`) menggunakan **React Native, Expo SDK 58, TypeScript (`strict`), Expo Router, Supabase, dan arsitektur Modular Monolith** (`DEC-018`, `DEC-022`).

Dokumen ini menjadi induk arsitektur (*Master Blueprint*) yang mengoordinasikan seluruh spesifikasi teknis (`SPEC-002` s.d. `SPEC-009`), arsitektur performa, kesiapan operasional, serta peta dependensi sebelum fase *bootstrap* dan implementasi dimulai.

---

## 2. Peta Spesifikasi & Hubungan Antardokumen

| Dokumen | Cakupan Resmi | Keputusan Terkait |
| :--- | :--- | :--- |
| [WORKSPACE_AUDIT.md](./WORKSPACE_AUDIT.md) & [WORKSPACE_PREPARATION.md](./WORKSPACE_PREPARATION.md) | **`SPEC-001`**: Audit codebase lama, backup SHA-256 `53/53` file, `.gitignore`, & inisialisasi Git | `DEC-007`, `DEC-008`, `DEC-009`, `DEC-030` |
| [SPEC_002_003_ARCHITECTURE_AND_STACK.md](./SPEC_002_003_ARCHITECTURE_AND_STACK.md) | **`SPEC-002` & `SPEC-003`**: Baseline Expo SDK 58, Modular Monolith, batas modul, `DatabasePort`, Event Bus, & State Management | `DEC-017`, `DEC-018`, `DEC-022`, `DEC-023`, `DEC-026` |
| [SPEC_004_005_DATA_LEDGER_AND_SYNC.md](./SPEC_004_005_DATA_LEDGER_AND_SYNC.md) | **`SPEC-004` & `SPEC-005`**: Local-first SQLite + Drizzle (Mobile), Cloud-first Supabase (Web), Sync Outbox, Idempotency, Ledger *append-only*, & 6 Jenis Aset Tetap | `DEC-011`, `DEC-013`, `DEC-019`, `DEC-023`, `DEC-025` |
| [SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md](./SPEC_006_007_SECURITY_BACKEND_AND_PORTABILITY.md) | **`SPEC-006` & `SPEC-007`**: Supabase Auth, Transisi Guest → Cloud, RLS Policies, Layered Security, Privacy Monitoring, CSV/JSON Export/Import, Backup/Restore, & Account Deletion | `DEC-019`, `DEC-020`, `DEC-021`, `DEC-024`, `DEC-028` |
| [SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md](./SPEC_008_009_PRODUCT_DESIGN_AND_ASSETS.md) | **`SPEC-008` & `SPEC-009`**: PRD 10 Modul MVP, Skippable Guided Onboarding, Gamifikasi Non-Manipulatif, Design System (Mint/Teal), & Aset 2.5D Cute Glossy Mone | `DEC-004`, `DEC-005`, `DEC-010`–`DEC-016`, `DEC-029` |

---

## 3. Arsitektur Sistem Menyeluruh

```mermaid
flowchart TB
    subgraph ClientMobile["Mobile Client (Android & iOS — Local-First)"]
        UI_M["Expo Router + Clean RN UI (Mone 2.5D selektif)"]
        State_M["TanStack Query (Cache) + Zustand (UI/Session)"]
        Domain_M["10+ Domain Modules (Modular Monolith)"]
        Port_M["DatabasePort & AuthPort Interfaces"]
        SQLite["expo-sqlite + Drizzle ORM + sync_outbox"]
        SecStore["expo-secure-store (Tokens, PIN Hash/Salt)"]
        UI_M --> State_M --> Domain_M --> Port_M
        Port_M --> SQLite
        Port_M --> SecStore
    end

    subgraph ClientWeb["Web Companion (Cloudflare Pages — Cloud-First)"]
        UI_W["Expo Router Web + Clean UI"]
        State_W["TanStack Query + Zustand"]
        Domain_W["Shared Domain Modules"]
        Port_W["DatabasePort (Supabase Web Adapter)"]
        UI_W --> State_W --> Domain_W --> Port_W
    end

    subgraph Cloud["Supabase Cloud Backend"]
        Auth["Supabase Auth + JWT"]
        PG["PostgreSQL + Row Level Security (RLS)"]
        RPC["Idempotent Sync RPC & Delta Pull"]
        Storage["Supabase Storage (Opsional/Avatar/Backup)"]
    end

    SQLite <-->|"HTTPS Delta Sync + idempotency_key"| RPC
    Port_W <-->|"HTTPS + RLS"| PG
    ClientMobile <--> Auth
    ClientWeb <--> Auth
    RPC --> PG
```

### Prinsip Aliran Data Inti
1. **Mobile (`Android` / `iOS`) selalu menulis ke SQLite lokal terlebih dahulu:** Transaksi selesai dalam hitungan milidetik tanpa menunggu jaringan. Mutasi yang perlu disinkronkan otomatis dicatat ke `sync_outbox` dalam satu transaksi ACID SQLite yang sama.
2. **Web (`Cloudflare Pages`) beroperasi *cloud-first*:** Karena Web pendamping pada MVP tidak menggunakan SQLite WASM (`DEC-023`), `DatabasePort` pada target Web langsung berinteraksi dengan Supabase PostgreSQL yang dilindungi RLS dan *httpOnly/secure session*.
3. **Domain tidak mengenal vendor:** Seluruh logika bisnis (perhitungan saldo, budget, reversal, gamifikasi) berada di `modules/` dan `core/` serta hanya berbicara lewat antarmuka (`DatabasePort`, `SecureStoragePort`, `EventBus`).

---

## 4. Performance Architecture & Resource Budgets

Target pengguna di Indonesia mencakup perangkat Android *entry-level* (RAM 3–4 GB, chipset kelas menengah-bawah). Arsitektur performa ditetapkan dengan angka batas terukur:

| Area Performa | Target & Klasifikasi | Cara Mengukur & Kondisi Uji | Mekanisme & Strategi Mitigasi Jika Meleset |
| :--- | :--- | :--- | :--- |
| **Cold Start Time (Android)** | `<= 2.0 detik` (*Aspirational*; **Hard Gate:** `<= 3.0 detik`) | `adb shell am start -W` (TTID) pada Android fisik RAM 3–4 GB (release build). | Hermes aktif, lazy route loading Expo Router, tidak memuat riwayat penuh di startup. *Mitigasi:* defer inisialisasi modul sekunder (*reports/gamification*) pasca *first frame*. |
| **Frame Rate UI & Scroll** | `60 FPS` (**Hard Requirement** pada daftar transaksi) | Android GPU Profiling / React DevTools Profiler saat scroll 1.000 item di Android 3–4 GB RAM. | `FlatList` teroptimasi / `FlashList`, UUID key stabil, nol Lottie/bayangan berat per item. *Mitigasi:* migrasi list ke `@shopify/flash-list` & penyederhanaan kartu. |
| **Query Agregasi Dashboard** | `<= 50 ms` (**Hard Requirement**) | Benchmark `performance.now()` di `expo-sqlite` dengan dataset sintetis 10.000 baris. | Indeks SQLite `(owner_scope_id, occurred_at)`, `(asset_id, occurred_at)`, `(category_id, occurred_at)` + `SUM()`/`GROUP BY` SQL. *Mitigasi:* *covering index* atau *monthly summary cache*. |
| **Budget Aset Visual per Layar** | `<= 200 KB` total raster (**Hard Requirement**) | Pemeriksaan ukuran file `assets/` yang dimuat per route sebelum build rilis. | Format wajib **WebP** terkompresi (`DEC-029`) + `expo-image` caching. *Mitigasi:* kompresi ulang WebP (q=80) & batasi dimensi maksimal `@2x`. |
| **Ukuran APK Rilis Awal** | `<= 35 MB` per-ABI AAB download (**Hard**); *Universal APK* (*Aspirational*) | Cek ukuran artefak output `eas build` (`preview` APK & `production` AAB). | `lucide-react-native` tree-shakeable (tanpa `@expo/vector-icons`). *Mitigasi:* aktifkan `enableProguardInReleaseBuilds` / R8 shrinker & split ABI Play Store (AAB). |
| **Manajemen Memori** | Tanpa *memory leak* / *stale subscription* (**Hard**) | Uji navigasi berulang 20x antar-tab via Profiler. | `gcTime: 5 menit` TanStack Query untuk histori besar, bersihkan listener `EventBus` saat unmount. |

---

## 5. Build, Deployment, Environment & Operational Readiness

### 5.1 Strategi Build & Distribusi (`DEC-027`)
- **Mobile Build (`EAS Build Cloud`):**
  - Profil `development`: Satu *EAS Development Build* stabil digunakan sepanjang iterasi kode JS/TS untuk menghemat kuota gratis EAS bulanan.
  - Profil `preview`: APK internal testing untuk verifikasi perangkat Android fisik.
  - Profil `production`: AAB (Android App Bundle) untuk Google Play Store dan IPA untuk Apple App Store.
- **Web Hosting (`Cloudflare Pages Free Tier`):**
  - Hasil build static SPA (`npx expo export --platform web`) dideploy otomatis ke Cloudflare Pages tanpa Cloudflare Workers pada fase awal.
  - Mendukung HTTPS otomatis, custom domain, dan CDN Asia Tenggara yang cepat untuk pengguna Indonesia.

### 5.2 Manajemen Environment & Secrets
- Repository hanya menyimpan `.env.example` dengan placeholder kosong (`EXPO_PUBLIC_SUPABASE_URL=`, `EXPO_PUBLIC_SUPABASE_ANON_KEY=`).
- `.env` lokal wajib tetap tercantum di `.gitignore` dan tidak pernah di-stage.
- **Keystore Android, Apple Distribution Certificate, dan Sentry Auth Token** disimpan hanya di **EAS Secrets**, bukan di workspace maupun Git.
- **Kunci `service_role` Supabase** hanya boleh berada di **Supabase Edge Functions secrets** (server-side, mis. untuk `delete-account`), **dilarang keras** berada di aplikasi klien (Mobile maupun Web).

### 5.3 CI/CD & Operational Handover (`AUD-08`)
- **CI Pipeline (GitHub Actions pada setiap PR ke `main`):**
  1. `npx tsc --noEmit` (nol error TypeScript `strict`).
  2. `npm run lint` (ESLint termasuk aturan batas import Modular Monolith).
  3. `npm test` (Jest unit test domain finansial, migrasi SQLite, scrubber Sentry, & portabilitas JSON).
- **Operational Handover Checklist Sebelum Rilis Publik:**
  - Seluruh EAS Secrets (Keystore Android, Apple Certs, Sentry DSN) terverifikasi.
  - RLS PostgreSQL & Edge Function `delete-account` teruji di staging Supabase.
  - Cloudflare Pages production build (`npx expo export --platform web`) terverifikasi HTTPS.

### 5.3 Observability & Monitoring (`DEC-028`)
- **Lapis Esensial (Aktif Sejak Hari 1):**
  1. `RootErrorBoundary` dan `ModuleErrorBoundary` untuk isolasi kegagalan UI (*fault isolation*).
  2. `StructuredLocalLogger` dengan *redaction* otomatis di perangkat.
  3. **Google Play Vitals** (Android crash/ANR) dan **App Store Connect Crash Reports / Xcode Organizer** (iOS crash/*hangs*).
- **Lapis Lanjutan Pra-Rilis Publik:**
  - **Sentry React Native** (Free Developer Plan: 5.000 error/bulan) dievaluasi dan disiapkan sebelum rilis publik Android/iOS dengan `beforeSend` *PII & financial data scrubber* wajib serta **`sessionReplay` dinonaktifkan permanen**.

### 5.4 Piramida Pengujian (*Testing Readiness*)
| Jenis Uji | Tooling | Cakupan Wajib |
| :--- | :--- | :--- |
| **Type & Static Check** | `tsc --noEmit` + ESLint | Wajib nol error sebelum merge ke `main`. |
| **Unit Test Domain Finansial** | Jest | Perhitungan integer minor unit, parser angka lokal Indonesia (`50.000,50`), *immutable reversal*, validasi 6 jenis aset, kalkulasi limit budget & utang/paylater. |
| **Repository & Migration Test** | Jest + SQLite in-memory / test runner | Uji migrasi skema SQLite naik/turun versi, constraint `idempotency_key`, isolasi `owner_scope_id`. |
| **Component & Flow Test** | `@testing-library/react-native` | Alur onboarding *skippable*, form transaksi anti-double-submit, PIN lock screen. |
| **Backend RLS Test** | Supabase SQL / pgTAP / integration script | Verifikasi user A tidak pernah bisa `SELECT`/`INSERT`/`UPDATE`/`DELETE` baris milik user B. |

---

## 6. Acceptance Criteria & Dependency Map Menuju Implementasi

### Urutan Gerbang Kerja (*Stage-Gated Roadmap*)

```mermaid
flowchart LR
    S5["Stage 5: Master Blueprint & Specs (Saat Ini)"] --> G1["Gerbang Persetujuan Stage 5"]
    G1 --> S6A["Stage 6A: Git Commit docs + Archive Branch + Cleanup (DEC-030)"]
    S6A --> S6B["Stage 6B: Bootstrap SDK 58 + npx expo-doctor Gate (DEC-022)"]
    S6B --> P1["Fase 1: Core, DB Port, SQLite, Security & Auth Foundation"]
    P1 --> P2["Fase 2: 10 Modul MVP + Sync Outbox + CSV/JSON"]
    P2 --> P3["Fase 3: Aset Mone Final, Sentry Scrubbing, & Rilis Android"]
    P3 --> P4["Fase 4: Rilis iOS, Web Cloudflare Pages, & Bisnis POS / Investasi"]
```

### Acceptance Criteria Global Sebelum Kode Aplikasi Dimulai
1. Seluruh dokumen Stage 5 (`SPEC-002`–`SPEC-009`) selesai dan disetujui Project Owner.
2. Urutan `DEC-030` dijalankan dengan verifikasi penuh: commit `docs/` + `.gitignore` + `.env.example` di `main` → branch `archive/legacy-prototype` → verifikasi backup SHA-256 & `.env` aman → cleanup legacy & `node_modules/` lama (~341 MB).
3. Bootstrap Expo SDK 58 lolos **`npx expo-doctor`** tanpa error kompatibilitas (`DEC-022`).

---

## 7. Daftar Keputusan yang Masih Pending (`PENDING PROJECT OWNER DECISION`)

Selama penyusunan Stage 5, tidak ditemukan kontradiksi dengan `DEC-001`–`DEC-030`. Hal-hal berikut ditandai **`PENDING PROJECT OWNER DECISION`** pada waktunya nanti (tidak memblokir penyelesaian Stage 5):

1. **Provinsi/Region Proyek Supabase (`SPEC-006`):** Penentuan region server Supabase (direkomendasikan **Singapore `ap-southeast-1`** untuk latensi terendah ke Indonesia) saat pembuatan proyek Supabase produksi dimulai.
2. **Kebijakan Password & OTP Auth Supabase (`SPEC-006`):** Pilihan metode login utama saat implementasi Auth (Email + Password, Magic Link/OTP, atau Google OAuth).
3. **Evaluasi Pra-Rilis Sentry (`DEC-028` / `SPEC-007`):** Keputusan final aktivasi akun/DSN Sentry sebelum rilis publik Android ke Google Play Store.
4. **Penyerahan Aset Identitas Utama Mone (`DEC-029` / `SPEC-009`):** Jadwal pengadaan file WebP final *2.5D Cute Glossy* Mone (App Icon, Splash, dan pose dasar) sebelum rilis MVP.
