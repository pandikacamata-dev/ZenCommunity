# ZenCommunity SA:MP - Vercel

## Deploy
1. Buat database PostgreSQL gratis di https://neon.tech dan salin connection string.
2. Upload isi ZIP ini ke GitHub, lalu import repository di https://vercel.com/new.
3. Vercel > Project > Settings > Environment Variables, tambahkan:
   - DATABASE_URL = connection string Neon
   - SESSION_SECRET = string acak panjang minimal 32 karakter
4. Redeploy.

Tabel database dibuat otomatis saat API pertama kali dipanggil. Pendaftar pertama menjadi admin. Akun dan daftar mod disimpan di PostgreSQL agar tidak hilang saat serverless function berganti instance.

Jangan pernah membagikan DATABASE_URL atau SESSION_SECRET. File preview.html tidak dibutuhkan untuk deployment.
