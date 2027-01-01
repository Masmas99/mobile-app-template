# Design System

Panduan visual dan token antarmuka untuk aplikasi React Native (Expo) di repositori ini.  
Seluruh token kode berada di `src/constants/theme.ts`.

---

## 1. Palet Warna (`BrandColors`)

### Warna Utama (Brand Blue)

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `BrandColors.primary` | `#2E74FA` | Warna brand utama, ikon/tab aktif, aksen interaktif |
| `BrandColors.primaryStrong` | `#2563EB` | Teks tombol di atas latar putih, penekanan kuat |
| `BrandColors.primaryDome` | `#3F87F6` | Awal gradasi vertikal form login & kubah lengkung |
| `BrandColors.primaryMid` | `#4E91FC` | Lapis tengah gradasi brand & tombol |
| `BrandColors.primarySoft` | `#81B6FA` | Lapis gradasi lembut & aksen sekunder |
| `BrandColors.primaryLight` | `#CBE0FB` | Indikator tab aktif, pembatas halus, latar placeholder |
| `BrandColors.primaryTint` | `#F2F7FD` | Latar belakang utama halaman (canvas) selain login |
| `BrandColors.toggleThumbActive` | `#357AF6` | Lingkaran *thumb* toggle saat aktif di atas latar putih |
| `BrandColors.white` | `#FFFFFF` | Kartu konten, teks di atas latar biru, latar tab bar |

### Surface Glassmorphism & Border (Di Atas Latar Biru)

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `BrandColors.surfaceGlass` | `rgba(255, 255, 255, 0.16)` | Latar input pill / kartu transparan di atas biru |
| `BrandColors.surfaceGlassFocused` | `rgba(255, 255, 255, 0.24)` | Latar input saat fokus, avatar header, badge kategori |
| `BrandColors.surfaceToggleOff` | `rgba(255, 255, 255, 0.35)` | Track toggle saat nonaktif di atas latar biru |
| `BrandColors.borderGlass` | `rgba(255, 255, 255, 0.85)` | Border tipis input & elemen glassmorphism |

### Teks & Netral

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `BrandColors.textPrimary` | `#0F172A` | Judul & teks utama di atas kartu putih |
| `BrandColors.textSecondary` | `#64748B` | Subjudul, label baris informasi |
| `BrandColors.textMuted` | `#94A3B8` | Ikon & label tab tidak aktif, teks sekunder ringan |
| `BrandColors.textOnPrimary` | `#FFFFFF` | Teks & ikon utama di atas latar biru |
| `BrandColors.textOnPrimaryMuted` | `rgba(255, 255, 255, 0.92)` | Subjudul & metadata di atas latar biru |
| `BrandColors.placeholderOnPrimary` | `rgba(255, 255, 255, 0.85)` | Placeholder input di atas latar biru |
| `BrandColors.borderSoft` | `#E2ECFF` | Border tipis kartu putih & pemisah baris (`InfoRow`) |
| `BrandColors.shadowPrimary` | `#1E40AF` | Warna shadow untuk header, kartu, dan tombol |

### Status Semantik

| Status | Warna Utama | Latar Lembut | Penggunaan |
| --- | --- | --- | --- |
| Success | `BrandColors.success` (`#16A34A`) | `BrandColors.successBg` (`#DCFCE7`) | Status berhasil / aktif |
| Warning | `BrandColors.warning` (`#D97706`) | `BrandColors.warningBg` (`#FEF3C7`) | Peringatan / pending |
| Error | `BrandColors.error` (`#EF4444`) | `BrandColors.errorBg` (`#FEF2F2`) | Error, tombol keluar |
| Error (di atas biru) | `BrandColors.errorTextLight` (`#FEE2E2`) | `BrandColors.errorSurface` (`rgba(239,68,68,0.2)`) | Banner & validasi di form login |

---

## 2. Gradasi (`Gradients`)

| Token | Warna | Locations | Penggunaan |
| --- | --- | --- | --- |
| `Gradients.brandHeader` | `['#1D5FE0', '#2E74FA', '#4B90FC', '#6CA8FF']` | `[0, 0.35, 0.72, 1]` | Header bersama (`BrandHeader`) di semua halaman selain login |
| `Gradients.brandVertical` | `['#3F87F6', '#4E91FC', '#81B6FA', '#CBE0FB', '#F2F7FD']` | `[0, 0.18, 0.48, 0.82, 1]` | Latar vertikal form login di bawah kubah biru |
| `Gradients.brandButton` | `['#4E91FC', '#2E74FA']` | default | Tombol aksi utama berwarna biru |

---

## 3. Radius & Spacing

### Border Radius (`Radius`)

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| `Radius.sm` | `8` | Elemen kecil / chip |
| `Radius.md` | `14` | Banner error, kotak kecil |
| `Radius.lg` | `20` | Kartu informasi & konten utama |
| `Radius.pill` | `27` | Input pill (tinggi `54`), tombol utama (`52`–`54`) |
| `Radius.full` | `999` | Badge, indikator slide, avatar lingkaran |

### Spacing (`Spacing`)

| Token | Nilai |
| --- | --- |
| `Spacing.half` | `2` |
| `Spacing.one` | `4` |
| `Spacing.two` | `8` |
| `Spacing.three` | `16` |
| `Spacing.four` | `24` |
| `Spacing.five` | `32` |
| `Spacing.six` | `64` |

Konstanta layout tambahan:
- `BottomTabInset`: `50` (iOS) / `80` (Android)
- `MaxContentWidth`: `800`

---

## 4. Tipografi

Menggunakan font sistem bawaan platform (`Fonts.sans` / `Fonts.mono`) dengan skala konsisten:

| Gaya | Ukuran | Weight | Warna Default |
| --- | --- | --- | --- |
| Judul Halaman / Hero | `28px` | `700` | `BrandColors.textOnPrimary` |
| Nama User (Header) | `20px`–`21px` | `700` | `BrandColors.textOnPrimary` |
| Judul Header Tengah | `18px` | `700` | `BrandColors.textOnPrimary` |
| Judul Kartu / Section | `15px`–`16px` | `700` | `BrandColors.textPrimary` |
| Input & Tombol | `15px`–`16px` | `500` / `700` | Sesuai konteks |
| Body / Subjudul | `13px`–`14px` | `400`–`500` | `BrandColors.textSecondary` / `textOnPrimaryMuted` |
| Caption / Badge | `10px`–`12px` | `500`–`700` | `BrandColors.textMuted` / `textOnPrimary` |

---

## 5. Komponen Utama & Aturan Penggunaan

### 1. Header Bersama (`src/components/brand-header.tsx`)
- **Wajib** digunakan untuk semua halaman utama setelah login (seperti **Home** dan **Profile**), **kecuali halaman Login**.
- Menggunakan `Gradients.brandHeader`, sudut bawah membulat `36`, shadow `BrandColors.shadowPrimary`, serta lapisan dekorasi cahaya (*light beam*, cincin konsentris, *orb* lembut, gelombang bawah, dan titik bintang).
- Selalu pasangkan dengan `<StatusBar style="light" />`.

```tsx
import { BrandHeader } from '@/components/brand-header';

<BrandHeader>
  {/* Konten header di sini */}
</BrandHeader>
```

### 2. Bottom Navigation / Footer (`src/components/app-tabs.tsx`)
- Latar belakang: `BrandColors.white`
- Indikator aktif: `BrandColors.primaryLight`
- Ikon & label aktif: `BrandColors.primary` (`fontWeight: '700'`)
- Ikon & label nonaktif: `BrandColors.textMuted` (`fontWeight: '500'`)
- Tab saat ini: **Home** (`index`) dan **Profile** (`profile`).

### 3. Kartu Konten Putih
- Latar: `BrandColors.white`
- Radius: `Radius.lg` (`20`)
- Border: `1px` `BrandColors.borderSoft`
- Shadow lembut: `shadowColor: BrandColors.shadowPrimary`, `shadowOpacity: 0.06`, `elevation: 3`

### 4. Halaman Login (`src/components/login-screen.tsx`)
- Area atas menampilkan gambar OG WebP (`assets/images/og-loginform.webp`) dengan safe area `BrandColors.primary`.
- Dipisahkan ruang putih bersih + lengkungan kubah biru (`BrandColors.primaryDome`) yang menyambung mulus ke `Gradients.brandVertical`.
- Input berbentuk pill (`Radius.pill`, tinggi `54`, `BrandColors.surfaceGlass`, border `BrandColors.borderGlass`) dengan ikon putih `Ionicons` di sisi kanan.
- Tombol **Masuk** berbentuk pill putih penuh dengan teks `BrandColors.primaryStrong`.

### 5. Ikonografi
- **Ikon Menu & Fitur Utama (Wajib)**: Menggunakan **ikon ilustrasi datar (*flat illustration*) berbentuk lingkaran biru cerah (`#3B96FF`)** dengan bayangan lembut (contoh: `assets/images/icon-users.webp`).
  - Format file: `.webp` (`256×256`, potongan lingkaran bersih dengan sudut transparan) disimpan di `assets/images/icon-<nama-fitur>.webp`.
  - Ukuran render di kartu menu: `48×48`, `borderRadius: 24`, dengan shadow lembut (`shadowOpacity: 0.16`, `elevation: 4`).
  - Setiap pembuatan menu atau fitur baru di Dashboard harus mengikuti gaya ikon ilustrasi lingkaran ini.
- **Ikon UI Kecil / Aksi**: Menggunakan `Ionicons` dari `@expo/vector-icons` (input, tombol aksi, chevron, mata password) serta SF Symbols / Material Icons (`sf` & `md`) pada `NativeTabs`.

---

## 6. Contoh Pemakaian Token

```tsx
import { BrandColors, Gradients, Radius } from '@/constants/theme';
```

> **Aturan**: Hindari menulis warna hex secara langsung (*hardcode*) di komponen baru. Selalu ambil dari `BrandColors`, `Gradients`, dan `Radius` di `src/constants/theme.ts`.
