# Tanya AI — BankAI + Vercel

Aplikasi chat AI sederhana. Frontend statis (`public/index.html`) dan satu serverless function (`api/chat.js`)
yang memanggil API BankAI (kompatibel OpenAI) dengan API key yang disimpan aman di Vercel.

## Struktur
```
api/models.js      # daftar model dari BankAI
api/health.js      # cek model realtime
api/journal.js     # pencarian jurnal (panel Cari jurnal)
lib/journal.js     # OpenAlex/Crossref, pembersih topik, Mode Riset
lib/bankai.js      # pemilihan API key & pengenal error key
lib/catalog.js     # daftar model gratis/berbayar/kosong
api/web-image.js   # cari/unduh gambar internet
api/image.js       # pembuat gambar (opsional)
api/image-edit.js  # edit gambar (opsional)
vercel.json        # batas waktu fungsi 60 detik
api/chat.js        # backend (serverless), memanggil https://bankai.web.id/api/chat/completions
public/index.html  # tampilan chat
.env.example       # contoh environment variable
```

## 1. Siapkan API key
(File `.env` sudah berisi API key dan base URL. JANGAN upload `.env` ke GitHub.)
1. Daftar/login di https://bankai.web.id/register
2. Top-up lewat QRIS, lalu salin API key dari dashboard.

## 2. Coba di komputer (opsional)
```bash
npm i -g vercel
cp .env.example .env     # isi BANKAI_API_KEY
vercel dev
```
Buka http://localhost:3000

## 3. Deploy ke vercel.app
**Lewat GitHub (disarankan)**
1. Upload folder ini ke repo GitHub baru.
2. Di https://vercel.com/new pilih repo tersebut (Framework Preset: *Other*), lalu klik Deploy.
3. Buka Settings → Environment Variables, tambahkan:
   - `BANKAI_API_KEY` = API key kamu
   - `BANKAI_MODEL` = `auto-FREE` (model bawaan; pengguna bisa memilih lewat dropdown)
   - `SYSTEM_PROMPT` = (opsional) kepribadian AI-mu
4. Klik Redeploy. Situsmu aktif di `https://nama-project.vercel.app`.

**Lewat CLI**
```bash
vercel                       # ikuti pertanyaan, buat project
vercel env add BANKAI_API_KEY
vercel --prod
```

## Gaya jawaban
Tiga tombol di atas kolom ketik: **Biasa** (seimbang), **Cepat** (singkat, maks 600 token) dan **Kritis** (memeriksa asumsi, risiko, dan alternatif).

## Lampiran (tombol 📎)
- Gambar (maks 5, otomatis diperkecil), PDF, Word (.docx), ZIP, dan semua file teks/kode.
- PDF/Word/ZIP dibaca di browser lalu dikirim sebagai teks (maks 100.000 karakter per file, 130.000 per pesan).
- Batas yang tidak bisa dihilangkan: ukuran permintaan Vercel (±4,5 MB), panjang konteks model, dan saldo token.
- PDF hasil scan, .doc/.xls/.ppt lama, dan file biner tidak bisa dibaca.

## AI membuat file untuk diunduh
Minta di chat, mis. "buatkan laporan dalam file Word" atau "buatkan proyek web dalam ZIP". AI menulis isi file, lalu browser membuat tombol **Unduh**.
- Word (.docx) dan PDF: tersusun rapi otomatis (judul, bab, daftar bertingkat dan bernomor, tabel, kutipan, blok kode, nomor halaman). Tanpa gambar. PDF hanya mendukung huruf Latin (tanpa emoji atau aksara lain).
- ZIP: jika AI membuat 2 file atau lebih, muncul tombol **Unduh ZIP** (struktur folder didukung).
- Teks/kode: txt, md, csv, json, html, css, js, py, dll.
- Tidak bisa: xlsx, pptx, dan file biner lain.

## Cari jurnal terbaru dan Mode Riset
- **🔬 Cari jurnal** (menu ☷, kartu beranda, atau `Ctrl+K`): mencari artikel ilmiah dari **OpenAlex** (utama) dan **Crossref** (cadangan otomatis). Filter: tahun (bawaan tahun berjalan), urutan (relevan / terbaru / paling banyak dikutip), bahasa, hanya akses terbuka, dan sumber. Tidak perlu API key.
- Setiap hasil: judul tertaut DOI, penulis, jurnal, tanggal, jumlah kutipan, abstrak, lencana Akses terbuka. Tombol **💬 Tanyakan ke AI** (abstrak dilampirkan ke chat), **📋 Sitasi** (APA), **⭐ Simpan**, dan **📄 Baca** bila ada PDF terbuka.
- **Pustaka saya**: daftar referensi tersimpan di browser (maks 200), bisa disalin semua atau diunduh sebagai Word (daftar pustaka APA).
- **Mode Riset** (pil 🔬 Riset di atas kolom ketik): sebelum menjawab, server mencari jurnal terbaru untuk topikmu (kalimat perintah dibersihkan; topik berbahasa Indonesia juga dicari dengan kata kunci Inggris yang dibuat model gratis), lalu hasilnya diberikan ke AI sebagai **data**. AI diminta merujuk dengan [n] dan dilarang mengarang referensi/DOI. Sumbernya tampil di bawah jawaban dan ikut tersimpan di riwayat.
- Catatan: AI hanya membaca abstrak, bukan isi penuh artikel. Tautan, DOI, dan sitasi APA tetap perlu diperiksa sebelum dipakai di karya ilmiah.
- Opsional: isi `CONTACT_EMAIL` di Environment Variables Vercel agar OpenAlex/Crossref memberi akses lebih lancar (polite pool).

## Menu utama
Tombol ☷ di header atau `Ctrl+K`: 15 fitur dalam 4 kelompok dengan kotak pencarian (ketik "pdf", "jurnal", "tema", lalu Enter). Di HP tombol 🔄 disembunyikan karena sudah ada di menu.

## Konversi dan kompres file (tombol 🔄 di header)
- **Word → PDF**, **PDF → Word**, **TXT/MD → PDF atau Word**, **Kompres Word**, **Kompres PDF**. Semua diproses di browser, file tidak diunggah ke server.
- Konversi bersifat sederhana: judul, paragraf, daftar, tabel, dan gambar dipertahankan. Font, kolom, dan tata letak asli tidak.
- PDF → Word memakai ukuran huruf untuk mendeteksi judul, membuang nomor halaman/kop berulang, dan menyambung paragraf antarhalaman. Tabel dan PDF berkolom banyak jadi teks biasa. PDF hasil scan tidak bisa diubah (tanpa OCR).
- Kompres Word memperkecil gambar di dalam dokumen. Kompres PDF mengubah halaman jadi gambar JPEG (teks tidak bisa diseleksi lagi), jadi hanya cocok untuk PDF scan/penuh gambar. Jika hasilnya tidak lebih kecil, unduhan tidak disediakan.
- Pembuat PDF kini memakai pdf-lib (dimuat dari CDN saat dibutuhkan), pembaca Word memakai pembaca docx bawaan (tanpa mammoth).

## Mode Argon
⚙ → AI → Kecepatan jawaban → **Argon (dokumen panjang & penalaran)**: konteks 40 pesan, file dibaca sampai 1 juta karakter (bukan 100 ribu), jawaban tanpa batas, dan AI diminta menganalisis mendalam. Tombol "Pakai model gemini-4-argon" memilih modelnya (±60x token, boros). Batas Vercel ±4,5 MB per kirim tetap berlaku.

## Jika muncul "API key tidak berlaku"
Pesan ini berasal dari BankAI: key `sk-bankai-` lama sudah dicabut atau di-regenerate. Aplikasi tidak bisa membuat key baru, tetapi:
- **Tidak lagi macet**: model berbayar otomatis dialihkan ke model gratis (`auto-FREE`, bisa diubah lewat `BANKAI_FALLBACK_MODEL`), dengan keterangan di bawah jawaban. Banner peringatan dan tanda 🔒 muncul di daftar model.
- **Perbaiki tanpa Redeploy**: login sekali ke bankai.web.id agar key tersinkron, salin key terbaru, lalu tempel di ⚙ → AI → API key BankAI → Simpan → Cek API key. Key pribadi disimpan hanya di browser itu dan tidak ikut Cadangkan.
- **Atau lewat Vercel**: ganti nilai `BANKAI_API_KEY` di Environment Variables, lalu Redeploy.
- Berkas baru: `lib/bankai.js` dan `lib/catalog.js` (harus ikut di-upload).

## Supaya jawaban tidak lambat
- ⚙ → AI → **Kecepatan jawaban**: *Seimbang* (konteks penuh), *Cepat* (10 pesan terakhir, jawaban maks ±1200 token), *Ngebut* (4 pesan terakhir, maks ±500 token). Permintaan dokumen tidak pernah dipotong.
- Petunjuk file/gambar untuk AI hanya dikirim saat relevan, jadi prompt chat biasa jauh lebih pendek (lebih cepat dan hemat token).
- Fungsi server "dipanaskan" otomatis saat aplikasi dibuka dan tiap 4 menit selama tab aktif, mengurangi jeda pada pesan pertama.
- Pilih model tercepat: ⚙ → AI → Cek model gratis → Pilih tercepat.
- Di dashboard Vercel: Settings → Functions → Function Region, pilih **Singapore (sin1)** jika tersedia di paketmu. Lokasinya paling dekat dengan Indonesia.

## Gambar di dokumen Word/PDF dan dari internet
- Minta di chat, mis. "Buatkan laporan tentang Candi Borobudur dalam Word dengan 2 foto". AI menulis tag gambar di dalam dokumen:
  - `![ket](cari:Borobudur temple)` mencari foto di Wikimedia Commons (lisensi terbuka). Sumber, nama fotografer, dan lisensi dicetak otomatis di bawah gambar.
  - `![ket](lampiran:N)` memakai gambar yang kamu unggah (nomornya dicatat otomatis di pesanmu).
  - `![ket](https://...)` hanya untuk URL gambar langsung yang kamu berikan sendiri.
- Di jawaban chat biasa, gambar `cari:...` ditampilkan langsung (klik untuk memperbesar), lengkap dengan sumber dan lisensi.
- Tombol **🌐 Cari gambar** di atas kolom ketik: cari foto sendiri, klik hasilnya untuk melampirkan ke chat.
- Server (`api/web-image.js`) yang mengunduh gambar karena browser dilarang mengambil gambar lintas situs. Alamat internal/privat diblokir, ukuran maks ±2,8 MB, JPEG/PNG/WebP/GIF.
- Maks 6 gambar per dokumen. Gambar yang gagal diganti keterangan, dokumen tetap dibuat.
- Pengaturan: ⚙ → "Izinkan AI menyisipkan gambar ke dokumen" (mati = AI tidak diberi petunjuk gambar dan gambar internet diblokir).
- Lampiran gambar hanya tersedia selama sesi chat (tidak ikut tersimpan di riwayat).

## Tampilan PC dan HP
- PC: panel riwayat permanen di kiri, pengaturan sebagai panel samping kanan dengan 3 tab (Umum, AI, Aplikasi), petunjuk keyboard di kolom pesan.
- HP: panel riwayat geser dari kiri, pengaturan sebagai lembar bawah, tombol ↓ ke pesan terbaru, input 16px (tidak memicu zoom di iPhone).

## Menu pasang aplikasi
- Banner "Pasang Tanya AI" dan ikon 📲 di header muncul otomatis saat bisa dipasang (Chrome/Edge di PC dan Android). Banner bisa ditutup (muncul lagi setelah 14 hari), ikon tetap ada.
- iPhone/iPad: banner "Cara pasang" membuka petunjuk Bagikan → Tambah ke Layar Utama.
- ⚙ → Aplikasi: status pemasangan, tombol Pasang sekarang, petunjuk sesuai perangkat, dan daftar pintasan keyboard.

## Fitur yang bisa dipakai dan dimiliki
- **Prompt tersimpan dan template** (📋): 8 template bawaan dan prompt buatanmu sendiri.
- **Pencarian riwayat** dan **ganti nama** percakapan (✎).
- **Edit pesan terkirim** (✎ Edit): pesan dan jawaban sesudahnya dihapus, teks kembali ke kolom ketik.
- **Ekspor percakapan** ke Markdown, Word, atau PDF.
- **Cadangkan dan pulihkan** semua data (riwayat, prompt, pengaturan) ke satu file JSON. Datamu milikmu sendiri.
- **Instruksi kustom**: preferensi permanen yang selalu diikuti AI (maks 600 karakter).
- **Ukuran teks**, pintasan keyboard (`/` fokus ke kolom pesan, `Alt+N` chat baru, `Esc` menutup menu).
- **Pasang sebagai aplikasi (PWA)**: bisa dipasang di layar utama HP/PC (`manifest.webmanifest`, `sw.js`, ikon).

## Menu tambahan
- **Riwayat chat:** tersimpan di browser perangkat ini (maks 30 percakapan), bisa dibuka lagi, dihapus, atau diekspor ke .md. Gambar tidak ikut tersimpan.
- **Peran AI:** Asisten umum, Tutor sabar, Programmer, Penulis, Penerjemah, Konsultan bisnis, Pembimbing tugas kuliah.
- **Tema dan warna:** otomatis/terang/gelap dan 5 warna aksen.
- **Suara:** tombol 🎤 untuk dikte (Bahasa Indonesia) dan 🔊 Baca untuk membacakan jawaban. Tergantung dukungan browser.
- **↻ Ulangi:** membuat ulang jawaban terakhir.

## Realtime
- Jawaban muncul sambil diketik (streaming). Bisa dimatikan di ⚙ Pengaturan.
- Daftar model diambil langsung dari BankAI (`/models`); model baru otomatis muncul di grup "Baru dari BankAI". Status gratis/berbayar/kosong tetap dari daftar di `api/models.js`.
- `vercel.json` menaikkan batas waktu fungsi menjadi 60 detik.

## Model realtime yang bisa dipakai
- Daftar model dimuat ulang dari BankAI tiap 5 menit dan saat tab dibuka lagi.
- ⚙ Pengaturan → **Cek model gratis** menguji tiap model dengan permintaan 1 token (`api/health.js`). Hasilnya tampil di dropdown: ✅ + kecepatan (ms) untuk yang bisa, ⚠️ untuk yang gagal. Hasil berlaku 15 menit.
- **Uji model ini** menguji model terpilih, **Pilih tercepat** memilih model ✅ terdekat.
- **Alihkan otomatis**: jika model gagal (mis. kosong, error, atau token habis), pesan otomatis dikirim ulang lewat model gratis yang sehat. Dibalas oleh model mana akan tertulis di bawah jawaban.
- Catatan: menguji model berbayar memakai sedikit token. Tombol "Cek model gratis" hanya menguji model gratis.

## Tanda di daftar model
👁 bisa membaca gambar (berdasarkan jenis model) · ✏️ bisa mengedit gambar · 🎨 bisa membuat gambar. Tanda ✏️ dan 🎨 muncul untuk model yang kamu isi di `IMAGE_EDIT_MODEL` dan `IMAGE_MODEL`.

## Edit gambar dengan AI (opsional)
Isi `IMAGE_EDIT_MODEL` (nama model dari BankAI, pisahkan koma) lalu Redeploy. Tombol ✏️ muncul: lampirkan gambar, tulis perubahan, kirim. Memakai endpoint `POST /images/edits`; jika BankAI memakai path lain isi `IMAGE_EDIT_PATH`.

## Fitur buat gambar (opsional, nonaktif secara bawaan)
Dokumentasi BankAI hanya menyebut chat completions, jadi fitur ini belum terbukti didukung.
Kalau BankAI punya model gambar, isi `IMAGE_MODEL` di Environment Variables Vercel lalu Redeploy. Tombol 🎨 akan muncul otomatis.

## Catatan penting
- Jangan taruh API key di `index.html` atau commit file `.env`.
- Situs publik memakai saldo token-mu. Untuk dipakai umum, tambahkan login atau pembatasan per pengguna.
- Mau mengganti nama `xxx.vercel.app`: Vercel → Settings → Domains.
