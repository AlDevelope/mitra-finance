---
name: anti-slop-design
description: >-
  Guides intentional, human-crafted UI and visual design to eliminate generic
  "AI-generated" aesthetics (purple/cyan gradients, uniform card grids,
  sparkle badges, decorative glassmorphism, generic copy). Use whenever
  designing, building, styling, or auditing web pages, dashboards, components,
  landing pages, or design systems.
---

# Anti-Slop UI Design

Skill ini memastikan setiap antarmuka yang dibuat terasa **dirancang oleh desainer manusia yang memahami domain produknya**—bukan hasil template AI yang generik, berlebihan, dan seragam.

---

## Langkah 1: Tetapkan Arah Desain Sebelum Menulis Kode

Sebelum menulis JSX/HTML/CSS, periksa token desain yang sudah ada di proyek (font, warna, komponen sekitar). Lalu tetapkan **Design Brief singkat (5 poin)**:

1. **Konteks & Pengguna**: Siapa penggunanya dan apa tugas utamanya? (mis. operator keuangan yang memantau arus kas harian vs. publikasi editorial vs. aplikasi konsumen).
2. **Referensi Visual Spesifik**: Pilih satu karakter estetika yang nyata—mis. *Swiss financial ledger*, *warm utilitarian stationery*, *clean editorial grid*, atau *compact operational tool*. Hindari deskripsi kabur seperti *"modern, sleek, futuristic SaaS"*.
3. **Hirarki Permukaan & Warna**: Tetapkan 1 warna dasar netral, 1 warna permukaan terangkat (*elevated surface*), 1 warna teks utama (*ink*), **maksimal 1 warna aksen brand**, serta warna semantik (`success`, `warning`, `danger`) yang dipakai **hanya** untuk status—bukan hiasan.
4. **Tipografi**: Pilih kombinasi font yang disengaja (judul + isi + angka tabular). Jangan pasrah pada styling default tanpa hirarki ukuran, bobot, dan *letter-spacing*.
5. **Kepadatan & Ritme Layout**: Tentukan apakah halaman butuh ruang lega (editorial/landing) atau padat terstruktur (dashboard/tabel), dan tetapkan **satu titik fokus utama** per layar.

---

## Langkah 2: Daftar Terlarang ("Instant AI Tells")

Hindari pola-pola berikut kecuali pengguna memintanya secara eksplisit:

- **Gradien ungu/indigo-ke-cyan/pink** (`from-indigo-500 via-purple-500 to-pink-500`), *neon glow*, atau *ambient blurred orbs* melayang di latar belakang.
- **Teks bergradien** (`bg-clip-text text-transparent bg-gradient-to-r`) pada heading atau angka statistik.
- **Card-ception & Bento Grid seragam**: Membungkus semua elemen dalam kartu `rounded-2xl shadow-lg border p-6` yang identik, atau menumpuk kartu di dalam kartu.
- **Dekorasi ikon & badge palsu**:
  - Ikon `<Sparkles />`, bintang, atau roket sebagai pemanis judul.
  - Titik status berkedip (`animate-pulse` / `animate-ping`) padahal bukan indikator live streaming nyata.
  - Badge pill huruf kapital di atas setiap judul (*"✨ AI-POWERED"*, *"REAL-TIME"*, *"SMART SOLUTION"*).
  - Setiap stat card dipaksa punya ikon di dalam kotak warna pastel (`bg-blue-100 text-blue-600 rounded-xl p-3`).
- **Glassmorphism tanpa alasan**: Menggunakan `backdrop-blur` dan background transparan di atas latar solid/polos, atau bayangan berwarna tebal (`shadow-indigo-500/30`).
- **Animasi murahan**: `hover:scale-105` pada kartu besar (memicu getaran visual), *staggered bounce* pada setiap baris tabel, atau animasi masuk yang memperlambat interaksi harian.
- **Copywriting klise AI**: Kata-kata seperti *"Elevate"*, *"Supercharge"*, *"Seamless"*, *"Revolutionize"*, *"Solusi Cerdas Masa Depan"*, emoji berlebihan di tombol/menu, atau nama dummy klise (*Sarah Chen*, *John Doe*, *Acme Corp*).

---

## Langkah 3: Prinsip Desain Berkualitas Manusia

### 1. Tipografi & Presisi Angka
- Bangun kontras skala yang tegas antara judul, subjudul, isi, dan metadata. Gunakan *tracking* sedikit rapat (`tracking-tight` / `-0.02em`) untuk judul besar, normal untuk teks isi, dan `tracking-wide` hanya untuk label mikro uppercase berukuran kecil (`11px–12px`).
- **Wajib `tabular-nums`** (`font-variant-numeric: tabular-nums`) untuk semua angka finansial, mata uang, persentase, tanggal, dan kolom tabel agar digit sejajar vertikal.
- Rata kanan (*right-align*) untuk kolom angka di tabel; rata kiri (*left-align*) untuk teks.
- Batasi panjang baris paragraf (`max-w-[65ch]`) agar nyaman dibaca.

### 2. Disiplin Warna & Elevasi Halus
- Hindari hitam pekat `#000000` di atas putih murni `#FFFFFF`. Gunakan netral bertint halus (hangat seperti `#FAF9F6` / `stone`, atau sejuk yang terukur sesuai brand) dengan warna teks seperti `#111827` atau `#1C1917`.
- Bangun pemisahan visual lewat **perbedaan tone permukaan + garis tipis `1px`** (`border-black/8` atau `border-neutral-200`), bukan tumpukan `shadow-xl`.
- Batasi warna aksen primer hanya untuk **1 aksi utama (CTA)** per tampilan dan indikator state aktif. Tombol sekunder cukup netral/outline/ghost.

### 3. Layout Asimetris & Pengelompokan Tanpa Kotak Berlebihan
- Jangan selalu memakai formula *"4 KPI card sama besar + 2 grafik 50/50"*. Beri proporsi lebih besar pada metrik atau tugas terpenting (mis. ringkasan utama berupa strip/header ledger, atau grid asimetris 7:5 / 8:4).
- Gunakan **ruang kosong (whitespace)** dan garis pembatas tipis (*hairline divider*) untuk mengelompokkan informasi daripada memberi kotak border pada tiap blok kecil.
- Rancang untuk **data nyata dan kasus ekstrem**: nominal panjang (mis. `Rp 128.450.000`), nama nasabah panjang, *empty state* yang informatif, *loading skeleton* sesuai bentuk konten, dan tampilan mobile yang bersih tanpa overflow horizontal (target sentuh minimal `44x44px`).

### 4. Interaksi & Gerak yang Bermakna
- Gunakan transisi cepat dan tegas (`150ms–220ms`, `ease-out`) hanya untuk menjelaskan perubahan state (hover, buka/tutup drawer, pergantian tab).
- Untuk state hover pada kartu/baris interaktif, gunakan perubahan latar tipis atau penggelapan border—bukan pembesaran skala (`scale`).
- Pastikan semua kontrol interaktif memakai elemen HTML semantik (`<button>`, `<a>`, `<table>`) dengan `focus-visible` ring yang jelas, dan hormati `prefers-reduced-motion`.

### 5. Microcopy yang Jujur & Operasional
- Tulis label dan pesan seperti praktisi di domainnya: ringkas, langsung, dan tanpa basa-basi pemasaran.
  - Hindari: *"Kelola tagihan Anda secara cerdas dan efisien 🚀"*
  - Gunakan: *"Catat Pembayaran"* / *"3 tagihan jatuh tempo minggu ini"*

---

## Langkah 4: Audit Anti-Slop (Wajib Sebelum Selesai)

Tinjau ulang kode dan tampilan hasil render dengan checklist ini sebelum melaporkan selesai:

- [ ] **Squint Test**: Saat layar dilihat sekilas, apakah langsung jelas mana 1 elemen terpenting, atau semua elemen berteriak sama keras?
- [ ] **Slop Scan**: Nol gradien ungu/cyan tak diminta, nol teks gradien, nol ikon `<Sparkles />` dekoratif, nol `animate-pulse` palsu, nol kotak ikon pastel yang repetitif?
- [ ] **Box Audit**: Apakah ada kartu/border bersarang yang sebenarnya lebih bersih jika diganti whitespace atau divider `1px`?
- [ ] **Numeric Audit**: Apakah seluruh nominal, persentase, dan kolom angka memakai `tabular-nums` dan rata kanan pada tabel?
- [ ] **Color Discipline**: Apakah aksen utama hanya muncul pada CTA primer dan state aktif, sementara status warna hanya dipakai untuk makna semantik?
- [ ] **Real-Data & Responsive Check**: Apakah layout tetap rapi saat diisi teks panjang, angka besar, data kosong, dan dilihat di lebar layar mobile?
- [ ] **Accessibility Check**: Apakah kontras teks memenuhi WCAG AA dan fokus keyboard (`focus-visible`) terlihat jelas?
- [ ] **Visual Verification**: Jika dev server tersedia, periksa hasil render langsung di browser (desktop & mobile) untuk memvalidasi spasi, proporsi, dan keterbacaan—jangan hanya mengandalkan kode.
