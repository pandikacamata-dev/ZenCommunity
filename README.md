# ZenCommunity SA:MP

## Perubahan terbaru
- Tampilan kartu file publik mengikuti referensi: kartu gelap dengan garis aksen emas.
- Kartu menampilkan gambar cover, nama file, link, description, sumber link, tanggal, dan tombol **Buka Link**.
- Member yang login dapat memberi atau mengubah rating bintang 1–5. Rating rata-rata dan jumlah penilaian ditampilkan pada kartu.
- Admin tetap dapat mengunggah file dengan gambar yang dipilih dari Galeri HP.
- Menu ☰ dan Log out tetap tersedia; bagian sapaan akun dan daftar file pada halaman login tidak ditampilkan.

## Deploy
1. Upload isi ZIP ke GitHub atau deploy melalui Vercel.
2. Pastikan `DATABASE_URL` dan `SESSION_SECRET` sudah diatur di Vercel.
3. Redeploy. Tabel rating dan kolom tanggal dibuat otomatis saat API pertama dipanggil.

Catatan: Pengguna harus login untuk memberi rating. Kartu file publik ditampilkan setelah pengguna masuk ke halaman komunitas.
