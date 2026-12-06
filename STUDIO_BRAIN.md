# Studio Quality Brain (`STUDIO_BRAIN.md`) — Aturan Anti-Revisi Berulang

Dokumen ini adalah **memori permanen kualitas produksi** yang merangkum seluruh pelajaran dan revisi pengguna dari proyek **#01 sampai #10**. Tujuannya agar setiap video berikutnya langsung **menarik sejak percobaan pertama**, **bebas kesalahan berulang**, dan **minim revisi** sebelum *ACC 2* maupun *Final Render*.

---

## 1. Protokol Wajib: Self-Audit & Self-Learning

1. **Prefabs-First sebelum coding:** Sebelum menulis `scene/world.js` dan `scene/timeline.js`, impor rig standar dari `/prefabs_human.js`, `/prefabs_env.js`, dan `/camera_rig.js`, lalu ikuti **R1–R10** sebagai spesifikasi keras.
2. **Gerbang Self-Audit Pre-ACC-2 (Anti-Looping, Maks 2 Pass):**
   - Jalankan `studio_core/capture_keyframes.py` dan baca **output numerik `AUDIT WARN`** di terminal lebih dulu.
   - Inspeksi **hanya 2 gambar ringkasan** dengan `read_file`: `storyboard_3d_contact_sheet.png` + `hero_closeup_sheet.png` (2x2 detail resolusi tinggi) — **dilarang** membuka banyak PNG satuan agar hemat token.
   - Jika ada item §3 gagal, perbaiki terarah dan re-capture parsial via `--shots S01,S04` (~2 detik). **Batas keras maks 2 pass perbaikan** sebelum ACC 2; jika ada hal minor tersisa setelah pass 2, tampilkan transparan ke user untuk arahan.
3. **Aturan Belajar Mandiri (Sekali di Akhir Proyek, < 120 Baris):**
   - Perbarui **§4 Log Histori Pelajaran** **maksimal 1 kali setelah proyek selesai/ACC Final** (jangan di tengah *loop* revisi). Ringkas baris lama bila file mendekati 120 baris.

---

## 2. 10 Hukum Kualitas Studio (Anti-Revisi Berulang)

### R1 — Ilmu Sains Konkret & Sinkronisasi Mutlak Narasi–Visual
- ❌ **Anti-Pattern:** Cerita hanya dramatis tanpa penjelasan fisika/teknik, atau audio menyebut karakter berada di panggung namun storyboard tidak menampilkan panggung.
- ✅ **Standar Wajib:**
  - Setiap naskah wajib menyertakan **sisipan ilmu sains/mekanika nyata** (*mengapa* dan *bagaimana* fenomena terjadi secara fisik).
  - Setiap shot harus **secara literal** menampilkan lokasi, aksi tokoh, dan properti yang sedang diucapkan pada *timestamp* VO tersebut.

### R2 — Animasi Bergerak Nyata (Anti-Slideshow & Anti-Live-Action)
- ❌ **Anti-Pattern:** Visual tampak seperti foto diam yang hanya di-*pan/zoom* atau menggunakan karakter bergaya foto *live-action* nyata.
- ✅ **Standar Wajib:** Wajib berwujud **animasi 2D/3D murni** dengan bagian mekanis yang bergerak aktif, animasi tokoh/kamera yang hidup, transisi pencahayaan, dan partikel dinamis di setiap segmen.

### R3 — Nol Kotak Teks Bantu, Banner Header & HUD Pill (`no_helper_text_boxes: true`)
- ❌ **Anti-Pattern:** Label penjelasan mengambang (*floating sprite labels* seperti `"TERBAUT KOKOH"`, `"TANGKI BALAS"`), banner judul raksasa di atas frame, atau *badge* `#status-pill` yang menutupi objek dan merusak nuansa sinematik.
- ✅ **Standar Wajib:** Biarkan geometri 3D, *cutaway*, pencahayaan, dan gerakan menjelaskan cerita secara visual. Yang diizinkan di layar **hanya**:
  1. Caption sorot per kata bebas kotak di *safe zone* `9:16` (`bottom: 18.5%`).
  2. Penanda diegetik asli yang menempel langsung pada fisik benda nyata (nama lambung kapal, papan lantai kabin, angka jarum *speedometer*).
  3. Tipografi kinetik penutup `"KEPROK ATUH!"` saat segmen *outro*.

### R4 — Craft 3D Semi-Realistis, Material Padat & Pencahayaan PBR/IBL
- ❌ **Anti-Pattern:** Gedung atau objek padat tampak transparan/tembus pandang secara tidak sengaja, permukaan datar polos tanpa tekstur, atau pantulan lampu titik (*point light*) membuat rel/logam menyilaukan putih (*specular glare*).
- ✅ **Standar Wajib:**
  - Wajib aktifkan `RoomEnvironment` PMREM *Image-Based Lighting* (IBL) + komposisi *key/fill/rim light* + lampu interior kabin/ruangan.
  - Gedung dan struktur padat wajib **solid/opaque** (`transparent: false`), kecuali dinding *cutaway*/kaca disengaja lengkap dengan bingkai kusen yang jelas.
  - Gunakan tekstur PBR prosedural (`studio_core/web/textures.js` / kanvas detail): fasad tirai kaca bertingkat, jendela *emissive* bernuansa senja/interior, beton cor, aspal, logam *brushed steel* dengan `roughness` aman (`>= 0.32`) agar tidak *blown-out glare*.

### R5 — Anatomi Karakter Utuh & Tekstur Organik (Anti-AI-Slop)
- ❌ **Anti-Pattern:** Manusia berbentuk balok polos tanpa wajah, lengan melayang/terputus dari bahu, pegangan tangan (*handrail*) terlalu tinggi hingga memotong bahu, atau tanah digambar sebagai pola lingkaran/polkadot aneh.
- ✅ **Standar Wajib:**
  - Setiap karakter manusia wajib memiliki **kepala terpahat dengan wajah (mata, alis, rambut, leher)**, bahu dan lengan yang **menyatu mulus** ke batang tubuh dengan artikulasi sendi wajar, pakaian/tas bertekstur kain, dan ekspresi sesuai situasi.
  - Pastikan skala properti akurat: *handrail* berada di **tinggi pinggang (~0.95m)**, bukan setinggi bahu/dada.
  - Permukaan tanah, batuan, dan air wajib memakai tekstur organik berlapis (*noise*/strata alam), bukan bentuk geometris berulang seperti lingkaran polkadot.

### R6 — Background Eksterior Selalu Hidup & Penuh Konteks (Anti-Void)
- ❌ **Anti-Pattern:** Gedung, jembatan, atau objek utama berdiri sendirian di tengah lantai kosong atau cakrawala hampa tanpa lingkungan.
- ✅ **Standar Wajib:** Setiap *wide shot* eksterior wajib dikelilingi **lingkungan hidup berlapis**: deretan gedung *skyline* dan rumah warga tetangga, taman kota dengan pepohonan rindang, jalan raya dengan trotoar dan lampu jalan, kendaraan yang **berjarak rapi (tidak tumpang-tindih)**, awan langit, serta kabut atmosfer (`FogExp2`).

### R7 — Close-Up Mekanis Wajib Familiar & Berkonteks Nyata
- ❌ **Anti-Pattern:** Menampilkan komponen teknik abstrak (silinder, balok miring, roda tak jelas) melayang di latar gelap sehingga penonton awam tidak paham benda apa yang sedang dilihat.
- ✅ **Standar Wajib:**
  - Selalu tempatkan mekanisme teknis **di dalam konteks ruang nyatanya** (mis. *overspeed governor* terpasang di lantai beton ruang mesin di atas lubang poros + rel; *safety wedge brakes* terpasang tepat **di bawah lantai kabin lift** sehingga kabin dan sepatu penumpang tetap terlihat).
  - Tambahkan **petunjuk visual familiar bagi manusia umum** agar dalam 1 detik langsung terbaca (mis. dial *speedometer* analog dengan zona merah bahaya, katrol berputar dengan tali kawat yang jelas arah tariknya, atau dinding lorong beton yang tampak meluncur).

### R8 — Kontak Fisik Akurat (Anti-Melayang) & Split-Waterline Akuarium
- ❌ **Anti-Pattern:** Kapal, gedung, atau kendaraan tampak mengambang jauh di atas permukaan air/tanah akibat titik *pivot* keliru atau ilusi perspektif kamera, serta adegan bawah laut membuat langit siang di atas air ikut gelap.
- ✅ **Standar Wajib:**
  - Objek darat dan air wajib menempel **tepat (flush)** pada bidang kontak (`y = 0`) disertai bayangan kontak (*contact shadow*) atau kerah busa (*foam collar*) dan diuji langsung dari sudut pandang kamera.
  - Untuk adegan laut + bawah air, gunakan teknik **belahan akuarium (*split-waterline cross-section*)**: langit biru cerah tetap di atas `y = 0`, permukaan gelombang reflektif + pita busa *meniscus* putih terang tepat di garis `y = 0`, dan volume biru-kehijauan transparan + sorot sinar matahari (*caustic shafts*) + partikel air **hanya di bawah `y = 0`**.

### R9 — Framing Aman Rasio `9:16` Portrait
- ❌ **Anti-Pattern:** Kamera disetel seolah rasio `16:9` sehingga tepi kanan-kiri kapal, gedung, atau tokoh terpotong keluar layar pada rasio `9:16`, atau objek utama terlalu kecil.
- ✅ **Standar Wajib:** Ingat bahwa vertikal `9:16` punya horizontal FOV sempit (`~20°` pada vFOV `34°`). Tarik mundur jarak kamera atau atur komposisi vertikal agar subjek utama utuh, terbaca di *center-upper safe zone*, dan tidak bertabrakan dengan area caption bawah.

### R10 — Disiplin 2 Gerbang ACC, Pilihan Style di ACC 1 & Outro Wajib
- ❌ **Anti-Pattern:** Langsung merender suara atau MP4 sebelum naskah & style dipilih, merender draft MP4 animatic berulang yang boros waktu & token, atau lupa *outro* khas channel.
- ✅ **Standar Wajib:**
  - **ACC 1 (Naskah + Contoh Visual WYSIWYG):** Sajikan riset singkat, naskah *Attention Trap* 6 segmen + sisipan sains, dan **3–4 opsi Visual Style** beserta **pratinjau visual WYSIWYG asli** yang dirender langsung lewat `studio_core/render_style_previews.py` (`style_presets.js`). **Dilarang** memakai *mockup* `image-generator` eksternal agar pratinjau ACC 1 sama persis dengan *storyboard* ACC 2 dan MP4 final.
  - **ACC 2 (VO + Storyboard 14 Panel):** Revisi visual cukup ubah scene dan re-capture `storyboard_3d_contact_sheet.png` (~8 detik); **dilarang render draft MP4** kecuali diminta eksplisit.
  - **Outro Wajib:** Setiap video ditutup jeda napas `~0.18s` + `assets/audio/outro_keprok_atuh.wav` (`5.56s`) + animasi tepuk tangan audiens dan tipografi kinetik `"KEPROK ATUH!"`.

---

## 3. Checklist Audit Mandiri Pre-ACC-2 (10 Poin)

Sebelum menampilkan `storyboard_3d_contact_sheet.png` ke pengguna, pastikan **semua 10 poin** berikut bernilai **YA**:
1. `[ ]` **Nol teks bantu mengambang / banner header / `#status-pill`** di seluruh panel?
2. `[ ]` **Sains & sinkronisasi narasi:** Setiap shot cocok dengan isi kalimat VO dan menampilkan penjelasan sains secara visual?
3. `[ ]` **Background hidup (anti-void):** Tidak ada wide shot gedung/jalan dengan latar kosong polos?
4. `[ ]` **Keterbacaan objek awam (anti-abstrak):** Semua mesin/komponen *close-up* (detik tengah/mekanik) punya konteks ruang nyata & petunjuk familiar?
5. `[ ]` **Anatomi & proporsi tokoh:** Wajah, rambut, pakaian, lengan menyatu ke bahu, serta tinggi *handrail*/properti masuk akal?
6. `[ ]` **Material & pencahayaan PBR/IBL:** Bangunan solid/tidak tembus pandang tak sengaja, tekstur nyata, dan tidak ada *specular glare* putih berlebih?
7. `[ ]` **Kontak tanah & garis air akurat:** Tidak ada objek tampak melayang di atas lantai atau permukaan laut?
8. `[ ]` **Pemisahan atas/bawah air (jika ada laut):** Langit cerah di atas `y = 0`, garis buih `y = 0` tajam, biru + *caustics* khusus di bawah `y = 0`?
9. `[ ]` **Aman rasio `9:16`:** Subjek hero tidak terpotong tepi kiri/kanan dan tidak tertutup caption (`bottom: 18.5%`)?
10. `[ ]` **Outro `"KEPROK ATUH!"`:** Panel akhir menutup dengan selebrasi tepuk tangan + tipografi `"KEPROK ATUH!"` yang bersih?

---

## 4. Log Histori Pelajaran (`#01` – `#10`)

| Proyek | Masalah / Revisi Pengguna | Akar Masalah | Aturan Tetap |
| :--- | :--- | :--- | :--- |
| `#01_petir` | Kurang penjelasan sains; terasa foto diam (*AI slop*); banner header mengganggu; tokoh detik 7–11 tak terlihat & objek detik 53 tak dikenali | Naskah kurang fisika, masih memakai gambar diam + anotasi header besar | **R1, R2, R3, R7** |
| `#02_speaker` | VO menyebut Raka di panggung tetapi storyboard tidak menampilkan panggung; penambahan *signature outro* `"Keprok Atuh!"` | Prompt visual tidak sinkron dengan latar narasi; *outro* belum dibakukan | **R1, R10** |
| `#03_tiang_pancang` | Belum menawarkan opsi style di awal; gedung tampak transparan; tanah berpola lingkaran; tangan tokoh terputus dari badan (*AI slop*); minta animasi 3D sejati | Kurang gerbang pilihan style, *material transparency* salah, tekstur prosedural primitif, anatomi 3D belum terhubung | **R2, R4, R5, R10** |
| `#09_rp_flip` | Teks bantu mengambang menutupi scene; bagian atas kapal terlihat mengambang di atas air (S05/S12); air bawah laut kurang kontras dengan atas air (S05/S10/S12); double render MP4 memboroskan waktu & token | *Helper sprite text*, *camera-horizon parallax* tanpa garis buih `y=0` & langit gelap, alur 3 gerbang | **R3, R8, R9, R10** |
| `#10_rahasia_rem_lift` | Tekstur orang & gedung terlalu polos (*flat*); frame 3 & 13 background masih kosong; frame 7–10 komponen rem/governor tidak jelas wujudnya bagi orang awam; mobil tumpang tindih / *handrail* memotong bahu | Kurang IBL `RoomEnvironment` & detail wajah/pakaian, eksterior tanpa lingkungan kota/taman, *close-up* mekanik di *dark void* | **R4, R5, R6, R7** |
| `#11_rahasia_pintu_pesawat` | User kecewa karena pratinjau style AI (`image-generator`) di ACC 1 jauh berbeda dari hasil storyboard Three.js di ACC 2; lalu di review final frame 1 langit/awan polos kurang kontras, frame 2/3/5 tokoh tampak bengong seperti NPC, dan frame 4 tangan tidak menempel ke tuas | Memakai gambar AI eksternal alih-alih pratinjau WYSIWYG `studio_core`, *sky* datar tanpa gunung/bayangan/jejak angin, tokoh kaku tanpa *torso tilt*/ekspresi/lirik mata, dan animasi lengan FK tanpa *2-bone IK* ke tuas | **R2, R4, R5, R10 — WYSIWYG `style_presets.js`, awan dua-nada + bayangan + *contrail*, *expression rig* (`torsoPivot` + alis/mata/mulut), & 2-bone IK ke properti** |
| `#12_bandul_raksasa_gedung` | Kontur kaku & latar kota/kantor/komparasi terasa sepi pada versi awal sebelum beralih ke PBR/IBL | Kurang kepadatan gedung/properti di luar jendela, ring gunung antar-zona bocor ke kamera zona lain, serta *material* tanpa *bump map* halus | **R4, R5, R6, R9 — PBR/IBL + *lighting* cuaca dinamis, *bump map* permukaan logam las, bahu torso halus, serta isolasi visibilitas zona agar gunung latar tidak menutup kamera lain** |
