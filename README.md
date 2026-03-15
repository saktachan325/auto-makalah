# AutoMakalah Generator

Aplikasi pembuat makalah otomatis menggunakan Google Gemini AI.

## Cara Deploy ke Vercel

1. **Download ZIP** dari AI Studio.
2. **Ekstrak** file ZIP tersebut.
3. **Upload ke GitHub**:
   - Buat repositori baru di GitHub.
   - Upload semua file (pastikan `.gitignore` ikut terunggah).
   - **PENTING**: Jangan upload folder `node_modules` jika ada.
4. **Hubungkan ke Vercel**:
   - Pilih repositori ini di Vercel.
   - Di bagian **Environment Variables**, tambahkan:
     - Key: `GEMINI_API_KEY`
     - Value: (API Key Gemini Anda)
5. **Klik Deploy**.

## Catatan Pengembang
Jika terjadi error build, pastikan Anda menggunakan versi Node.js terbaru di Vercel (minimal v18).
