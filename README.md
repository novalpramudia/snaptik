# TikTok Downloader (Starter Project)

Project starter untuk web downloader video TikTok tanpa watermark, mirip Snaptik.

## Cara menjalankan

```bash
npm install
npm start
```

Lalu buka `http://localhost:3000` di browser.

## Struktur project

```
tiktok-downloader/
├── server.js          # Backend Express: scraping + proxy download
├── package.json
└── public/
    └── index.html      # Frontend form input + preview + tombol download
```

## Cara kerja

1. User paste link video TikTok di form.
2. `GET /api/download?url=...` — backend memakai library
   [`@tobyg74/tiktok-api-dl`](https://www.npmjs.com/package/@tobyg74/tiktok-api-dl)
   yang mencoba 3 metode ekstraksi berbeda (v1 → v3 → v2) secara berurutan.
   Kalau satu metode gagal (misal servernya lagi down atau TikTok ubah struktur),
   otomatis lanjut coba metode berikutnya — jadi lebih tahan banting dibanding
   scraping manual.
3. Hasil dari 3 versi tadi dinormalisasi jadi satu format seragam
   (`normalizeResult()`) supaya frontend tidak perlu tahu versi mana yang berhasil.
4. `GET /api/stream?url=...` — backend proxy stream video/gambar dari CDN ke
   browser user supaya tombol download berfungsi tanpa terkena CORS/hotlink block.
5. Mendukung juga TikTok slide/foto (`type: "image"`), bukan cuma video.

## PENTING — hal yang perlu kamu tahu

- **Library ini pakai server pihak ketiga** (bukan API resmi TikTok) untuk
  sebagian metodenya (v2/v3), jadi kadang bisa lambat atau down di luar kendali
  kita. Susunan fallback v1→v3→v2 dipakai supaya peluang berhasil lebih tinggi.
- **Testing**: karena aku (Claude) tidak punya akses jaringan ke tiktok.com dari
  sandbox ini, kode ini belum dites langsung. Jalankan `npm install` lalu
  `npm start` di komputer kamu sendiri dan coba dengan link video asli.
- **Kalau semua metode gagal**: cek pesan error yang dikembalikan di respons
  (field `error`) — biasanya berisi alasan dari library (video private, link
  salah, atau server pihak ketiga sedang down).
- **Legal**: scraping dan redistribusi konten TikTok tanpa izin berpotensi
  melanggar Terms of Service TikTok. Ini cocok untuk belajar/portofolio/
  penggunaan pribadi — kalau mau dijadikan layanan publik, pertimbangkan
  risiko hukum/ToS-nya sendiri.

## Troubleshooting umum

| Masalah | Kemungkinan penyebab |
|---|---|
| "Gagal memproses link" semua versi | Link salah/video private, atau semua server pihak ketiga sedang down — coba lagi beberapa menit lagi |
| Video 403 saat di-stream | CDN butuh header tambahan, coba tambah `Referer` lain di `/api/stream` |
| `Cannot GET /` | Struktur folder salah — pastikan `index.html` ada di dalam folder `public/` |
