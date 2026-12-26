# ZenCommunity

Versi ini menambahkan tombol **Hapus postingan** yang hanya ditampilkan kepada akun admin.

## Fitur
- Login dan pendaftaran akun.
- Akun pertama yang terdaftar otomatis menjadi admin.
- Admin dapat mengunggah file, deskripsi, link HTTPS, dan cover dari galeri.
- Admin dapat menghapus postingan melalui tombol **Hapus postingan** pada kartu file.
- Member biasa hanya dapat melihat postingan, membuka link, dan memberi rating; tombol hapus tidak ditampilkan.
- Endpoint penghapusan memeriksa sesi login dan role admin di server.
- Rating bintang 1–5.

## Deploy
Gunakan konfigurasi Vercel dan database Neon sebelumnya. Pastikan environment variables `DATABASE_URL` dan `SESSION_SECRET` (minimal 32 karakter) tetap terpasang.
