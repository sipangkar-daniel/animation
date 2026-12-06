---
name: lemo-opuscar
description: Bank referensi opsional berisi 99 film styles dalam 15 kategori visual (dari lemomo-ai/lemo-opuscar). Gunakan HANYA sebagai inspirasi tambahan saat user belum memilih gaya visual atau meminta opsi referensi gaya; tidak pernah menimpa pipeline utama studio atau arahan visual user.
---

# Lemo-Opuscar (Referensi Visual Opsional — 99 Styles)

## Aturan Prioritas Mutlak
1. **Pipeline utama studio (Fase 1–4, Approval 1–4, serta skill & engine aktif seperti `fframes-video`, `shot-director`, `storytelling-skills`, `threejs-scene`, `forma`) selalu menjadi prioritas mutlak.**
2. Skill ini **HANYA bank inspirasi tambahan**:
   - **JIKA user sudah menentukan konsep/gaya visual sendiri**, langsung ikuti instruksi user sepenuhnya tanpa memaksakan style dari Lemo-Opuscar.
   - **HANYA JIKA user belum menetapkan gaya visual atau secara eksplisit meminta opsi referensi**, sarankan **2–3 inspirasi style** yang paling relevan dari katalog.
3. Jangan mengubah, memotong, atau menggantikan mekanisme render pipeline utama project dengan `build.sh` milik demo Lemo-Opuscar kecuali user memintanya secara eksplisit.

## Lokasi Pustaka & Indeks Cepat
- **Indeks cepat 99 styles / 15 kategori:** Baca [opuscar_styles_index.md](opuscar_styles_index.md) di folder skill ini terlebih dahulu untuk mencari *slug* dan kategori visual yang cocok.
- **Repositori referensi lokal:** `D:\Project\animation\tools\repos\lemo-opuscar\`
  - Pedoman penyutradaraan film: `D:\Project\animation\tools\repos\lemo-opuscar\DIRECTOR.md`
  - Pedoman arsitektur render & audio: `D:\Project\animation\tools\repos\lemo-opuscar\TECHNIQUE.md`
  - Panduan spesifik tiap gaya: `D:\Project\animation\tools\repos\lemo-opuscar\styles\<slug>\STYLE.md` (dan `DEMO.md` hanya sebagai studi komparasi agar film baru tetap orisinal).
