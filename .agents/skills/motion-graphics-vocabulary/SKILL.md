---
name: motion-graphics-vocabulary
description: Kamus referensi opsional berisi 12 teknik gerak (kinetic typography, typewriter, easing, stagger, overshoot, anticipation, squash & stretch, parallax, punch-in, whip pan, mask reveal, count-up) untuk memperkaya kualitas animasi tanpa mengubah pipeline utama project.
---

# Motion Graphics Vocabulary (Referensi Opsional — 12 Teknik Gerak)

> **Aturan Prioritas:** Dokumen ini **HANYA kamus referensi pelengkap** saat menulis kode animasi (`fframes` Rust/Skia, Three.js, Canvas, CSS/HTML). **Pipeline utama studio (Fase 1–4, gerbang Approval 1–4, aturan anti AI-slop, dan instruksi user) selalu menjadi prioritas mutlak.** Jangan memaksakan semua teknik sekaligus; pilih hanya yang memperkuat fisika, kejelasan cerita, atau fokus penonton.

---

## 1. Teks & Tipografi

### 01. Kinetic Typography
- **Definisi:** Teks bergerak, muncul, menekankan ukuran/warna, atau berganti fokus selaras ketat dengan ritme ketukan audio atau *word-level timestamp* suara.
- **Parameter Rujukan:** Kunci transisi tepat pada *cue start/end*; bedakan skala/warna kata kunci sains (`1.06x–1.12x` atau aksen *highlight*) tanpa menggeser kata tetangga agar baris tetap stabil terbaca.
- **Implementasi Cepat:**
  - `fframes`: `Captions::highlight_with` memakai `scope.is_active()` + metadata `WordKind` (atau `frame.animate` pada `<text>`).
  - Web/Canvas/CSS: Sinkron terhadap `word_timings.json` dengan interpolasi `ease-out` singkat (`80–140 ms`).

### 02. Typewriter
- **Definisi:** Karakter teks muncul berurutan satu demi satu seperti ketikan terminal/log teknis disertai kursor berkedip.
- **Parameter Rujukan:** Gunakan kurva diskret `steps(n)` atau pemotongan string `&text[..n]` berbasis progress (`0.0..=1.0`), ditambah kursor blok/garis yang berkedip tiap `~0.5s`.
- **Implementasi Cepat:**
  - `fframes`: Hitung jumlah *char* `let count = (text.chars().count() as f32 * p).round() as usize;` lalu gabung kursor berkedip `Consolas`.
  - CSS: `animation: typing 1.2s steps(24, end), blink 0.6s step-end infinite`.

---

## 2. Fisika Gerak

### 03. Easing
- **Definisi:** Perubahan kecepatan sepanjang animasi agar gerak terasa bermassa alami; **hindari kurva `linear`** untuk kemunculan/perpindahan elemen UI atau karakter (pakai `linear` hanya untuk putaran mekanik kontinu atau arus tetap).
- **Parameter Rujukan:** Gunakan kurva cepat di awal lalu mendarat halus: `ease-out` / `cubic-bezier(0.16, 1, 0.3, 1)` (atau *exponential out*).
- **Implementasi Cepat:**
  - `fframes`: `Easing::CubicBezier(0.16, 1.0, 0.3, 1.0)` atau `Easing::EaseOut`.
  - CSS/JS: `cubic-bezier(0.16, 1, 0.3, 1)`.

### 04. Stagger
- **Definisi:** Kemunculan elemen-elemen terkait secara beruntun dengan selisih waktu kecil agar mata penonton membaca hierarki, bukan kebanjiran semua objek sekaligus.
- **Parameter Rujukan:** Jeda per item **`0.08s – 0.15s`** (`80–150 ms`).
- **Implementasi Cepat:**
  - `fframes`: Di dalam loop `for (i, item)`, geser start keyframe `at (i as f32 * 0.10)` pada timeline prabangun atau gunakan `AnimationRuntime` per item.
  - CSS/JS: `transition-delay: calc(var(--i) * 100ms)`.

### 05. Overshoot
- **Definisi:** Objek melaju sedikit melewati posisi target akhir lalu membal kembali mulus ke titik henti, memberi kesan ringan namun elastis dan hidup.
- **Parameter Rujukan:** Kurva `cubic-bezier(0.34, 1.56, 0.64, 1)` atau fisika pegas (*underdamped spring* ~`10%` melewati target).
- **Implementasi Cepat:**
  - `fframes`: `Easing::CubicBezier(0.34, 1.56, 0.64, 1.0)` atau `Easing::Spring { mass: 1.0, stiffness: 210.0, damping: 14.0 }`.
  - Three.js/Canvas: Pegas teredam (*spring-damper*) `vel += (target - pos) * k * dt; vel *= damping`.

### 06. Anticipation
- **Definisi:** Gerak awalan kecil ke arah berlawanan (mundur atau mengecil `0.90x–0.94x`) sebelum melesat ke aksi utama, memberi bobot mekanik dan terbaca jelas di 30 fps.
- **Parameter Rujukan:** Alokasikan **`15%–20%` awal durasi aksi** untuk ancang-ancang mundur/kompresi sebelum *release* cepat.
- **Implementasi Cepat:**
  - `fframes`: 2 segmen `timeline!`: `at 0.0 => 0.12, animate 0.0 => -18.0, Easing::EaseInOut`, lalu `at 0.12 => 0.48, animate -18.0 => 140.0, Easing::EaseOut`.

### 07. Squash & Stretch
- **Definisi:** Deformasi skala berlawanan (`scaleX` memanjang saat `scaleY` memipih, dan sebaliknya, menjaga luas/volume tetap seimbang) saat objek melesat cepat atau mendarat.
- **Parameter Rujukan:** Saat melesat cepat: misalnya `scaleX = 0.86, scaleY = 1.16`; saat menumbuk/mendarat: `scaleX = 1.18, scaleY = 0.84`, lalu kembali ke `1.0, 1.0` lewat `Spring`.
- **Implementasi Cepat:**
  - `fframes`: `Transform { translate_x, translate_y, scale: Scale { x: sx, y: sy }, .. }` berpusat di titik kontak/pantul.

---

## 3. Kamera & Ruang

### 08. Parallax
- **Definisi:** Lapisan kedalaman bergerak dengan kecepatan berbeda saat kamera menggeser (*truck/pan*), menciptakan ilusi ruang 2.5D yang nyata tanpa model 3D penuh.
- **Parameter Rujukan:** Rasio kecepatan standar:
  - **Background:** `0.2x` perpindahan kamera
  - **Midground:** `0.5x` perpindahan kamera
  - **Foreground:** `1.0x` perpindahan kamera (opsional `1.2x` untuk siluet paling depan)
- **Implementasi Cepat:**
  - `fframes`: Beri `Transform::translate(cam_x * 0.2, ...)` pada layer tirai/truss belakang, `cam_x * 0.5` pada backline/meja, dan `cam_x * 1.0` pada Raka/props depan.

### 09. Punch-In
- **Definisi:** *Snap zoom* cepat langsung ke titik fokus penting atau detail bukti sains untuk memberi aksen dramatis seketika tanpa potong adegan (*hard cut*).
- **Parameter Rujukan:** Perbesaran **`1.15x – 1.35x`** dalam durasi **`0.10s – 0.20s`** menuju titik pusat objek target.
- **Implementasi Cepat:**
  - `fframes`: `at punch_t => punch_t + 0.14, animate 1.0 => 1.24, Easing::CubicBezier(0.16, 1.0, 0.3, 1.0)` di sekitar koordinat fokus `(fx, fy)`.

---

## 4. Transisi

### 10. Whip Pan
- **Definisi:** Kamera bergeser sangat cepat secara horizontal atau vertikal (`0.18s–0.32s`) disertai regangan/kabur arah (*directional motion blur* sejajar sumbu gerak) untuk menyambung dua lokasi atau membandingkan sebab-akibat.
- **Parameter Rujukan:** Kurva cepat di tengah (`EaseIn` di akhir shot keluar -> `EaseOut` di awal shot masuk) + SVG `<feGaussianBlur stdDeviation="24,0">` atau garis streak cepat sejajar arah pan.
- **Implementasi Cepat:**
  - `fframes`: Overlap dua scene `Overlap::Previous(0.25)` sambil menggeser keluar scene lama `-1080px` dan masuk scene baru `+1080 -> 0px` dengan blur arah horizontal.

### 11. Mask Reveal
- **Definisi:** Membuka atau menutup tampilan adegan, diagram *X-ray* *cutaway*, atau lapisan grafik menggunakan kontur geometris yang melebar (*circle*, *inset*, atau *polygon*).
- **Parameter Rujukan:** Durasi `0.25s – 0.55s` memakai kurva `ease-out` untuk bukaan jendela pengetahuan (*cutaway reveal*).
- **Implementasi Cepat:**
  - `fframes`: SVG `<clipPath id="revealClip"><rect/circle ... /></clipPath>` membungkus `<g clip-path="url(#revealClip)">`.
  - CSS: `clip-path: inset(...)` atau `circle(... at ...)`.

---

## 5. Data & Angka

### 12. Count-Up
- **Definisi:** Interpolasi angka statistik/fisika (mis. `30.000 °C`, `20.000 Hz`, `5 menit`) naik mulus menuju nilai target agar penonton merasakan lonjakan skala besaran.
- **Parameter Rujukan:** Gunakan kurva `ease-out` agar angka melaju cepat di awal lalu melambat saat mendekati nilai final, diformat dengan pemisah ribuan (titik `.` untuk standar Indonesia).
- **Implementasi Cepat:**
  - `fframes`: `let val = (target as f32 * ease_out_p).round() as u64;` lalu format ribuan titik (`format_thousands_id(val)`).
