# Serahan Projek: Connect Card (BinaLab)

Dokumen serahan untuk AI atau pembangun seterusnya. Ditulis 10 Disember 2026.
Pemilik projek: **Danial, founder BinaLab** (syarikat: **ROI Resources**, Kota Bharu, Kelantan). Laman utama: https://binalab.my
Bahasa komunikasi dengan Danial: **Bahasa Melayu**, santai dan terus terang.

---

## 1. Ringkasan dalam 30 saat

- **Connect Card** ialah kad PVC hitam dengan NFC, dijual oleh BinaLab.
- **Website jualan dah siap dan di GitHub:** `danialrohaizat012-sys/connectcard`, dihoskan di Vercel pada `connectcard.binalab.my`. Ada Stripe Checkout, pek berbilang kad, dan pautan tap `/t/<slug>` yang terus buka WhatsApp.
- **Brief terbaru (Google Doc, lihat bahagian 5) mengubah hala produk.** Connect Card sekarang jadi **kad profil digital**:
  - Tap NFC **atau scan QR** buka page profil.
  - Kad dicetak sebagai stok dengan **nombor siri dan QR unik**.
  - Ada **Supabase** (dikongsi dengan Bina Menu), **log masuk pemilik**, **dashboard**, dan **pengaktifan dengan kod sekali guna**.
- **Belum ada kad dijual.** Laluan `/t/...` boleh ditukar ke `/c/...` dengan selamat sekarang.
- **Langkah seterusnya yang dicadangkan:** mockup muka kad dan tiga skrin, kemudian bina sistem Supabase untuk pilot 3 kad.

---

## 2. Latar belakang produk

### Idea asal
Kad nama fizikal selalu dibuang. Connect Card jadikan pertukaran kad satu tindakan yang terus berguna: orang tap kad, dan terus dapat cara hubungi pemilik.

### Sasaran pembeli
Orang yang kerap jumpa orang baru secara bersemuka:
- staf dan ejen sales
- usahawan kecil dan freelancer
- ahli komuniti dan penganjur
- pencipta kandungan dan jurugambar
- pelajar aktif dan pencari kerja

Hipotesis utama: kekerapan berjumpa orang baru lebih penting daripada sama ada pembeli itu usahawan.

### Jenama
- **"Connect Card"** ialah nama produk.
- **"ConnectMy"** pernah dicadangkan sebagai nama platform, tapi **belum muktamad**. Website sekarang guna "Connect Card · BinaLab".
- **Footer semua page:** "Dimiliki oleh BinaLab (ROI Resources)". Perkataan BinaLab ialah pautan ke https://binalab.my. Ini permintaan Danial, jadi kekalkan.

### Kad fizikal
- PVC hitam NFC, saiz CR80 (85.6 × 54 mm).
- **Cip disyorkan:** NTAG213. URL pendek muat dalam 144 bait, dan cip ini lebih murah daripada NTAG215.
- **Elak cip MIFARE Classic**, sebab iPhone tak boleh membacanya.
- **Modal (angka Danial):** kad RM3 + cetakan RM5 = **RM8 sekeping**.

---

## 3. Status kod: repo `danialrohaizat012-sys/connectcard`

**Branch:** `main`. **Commit terakhir:** `51e7f84`.
**Deploy:** Vercel, sambung terus ke repo. **Domain sasaran:** `connectcard.binalab.my`.

### Struktur
```
public/              dihoskan kepada umum (vercel.json: outputDirectory = public)
  index.html         landing page + borang tempahan (tema hitam, font Inter Tight)
  terima-kasih.html  selepas bayaran berjaya
  polisi.html        terma, penghantaran, bayaran balik, privasi (PDPA)
  prices.json        SATU sumber harga untuk website dan server
api/
  checkout.js        POST /api/checkout -> buat sesi Stripe Checkout, pulangkan { url }
  tap.js             GET /t/<slug> -> 302 ke https://wa.me/<nombor>?text=<ayat salam>
lib/order.js         validasi borang + bina parameter Stripe
data/cards.json      senarai kad aktif (TIDAK dihoskan; hanya dibaca oleh api/tap.js)
test/api.test.js     11 ujian (npm test), semua lulus
vercel.json          outputDirectory public, cleanUrls, rewrite /t/:slug -> /api/tap?slug=:slug
package.json         dependency: stripe 17.7.0; Node >= 20
```

### Harga semasa (`public/prices.json`, nilai dalam sen)
| Item | Harga |
|---|---|
| 1 kad | RM35 |
| Pek 3 kad | RM89 (RM29.67 sekeping) |
| Pek 5 kad | RM139 (RM27.80 sekeping) |
| Pos Semenanjung | RM8 (satu caj untuk satu order) |
| Pos Sabah, Sarawak, Labuan | RM12 |
| Pick up Kota Bharu | RM0, tetapi **tetap bayar online** melalui Stripe (pilihan Danial) |

Harga dinaikkan dari RM29 ke RM35 supaya ada ruang untuk kos iklan.

### Cara order berfungsi sekarang
1. **Borang di website:** pelanggan pilih pek. Untuk setiap kad, mereka isi nama paparan, nombor WhatsApp Malaysia dan ayat salam (maks 160 aksara). Ada pratonton mesej secara langsung.
2. **`/api/checkout`:** validasi di server, dengan harga **hanya** dari `prices.json`. Kemudian buat sesi Stripe Checkout:
   - `mode: payment`, `currency: myr`.
   - Untuk pos: Stripe kumpul alamat Malaysia dan nombor telefon.
   - Metadata: `pack`, `cards`, `delivery`, dan `card_1` ... `card_5`. Setiap `card_N` ialah JSON berisi `{ name, whatsapp, greeting, slug }`.
3. **Danial proses order secara manual:**
   - Lihat metadata di Stripe Dashboard.
   - Tambah entri ke `data/cards.json`, kemudian push.
   - Tulis URL ke cip NFC (app NFC Tools), dan uji pada iPhone dan Android.
   - Pos kad, atau atur pick up.

### Env var yang diperlukan di Vercel
- `STRIPE_SECRET_KEY`: guna `sk_test_...` dahulu, kemudian `sk_live_...`.
- `SITE_URL`: `https://connectcard.binalab.my`.

### Belum disiapkan sebelum lancar
1. **⚠️ Repo `connectcard` masih PUBLIC.** `data/cards.json` akan simpan nombor WhatsApp pelanggan, jadi tukar repo kepada **private**. Lebih baik lagi, pindahkan data kad ke Supabase (lihat bahagian 5).
2. Sambungkan domain: tambah `CNAME connectcard → cname.vercel-dns.com` di DNS binalab.my.
3. Di Stripe: hidupkan kaedah bayaran (kad, FPX, GrabPay), resit emel, dan notifikasi bayaran.
4. Buat satu bayaran ujian dengan kad `4242 4242 4242 4242`. **Stripe sebenar belum pernah diuji.** Ujian setakat ini guna mock.
5. Isi **emel dan nombor WhatsApp BinaLab** di `public/polisi.html`, bahagian `#hubungi`. Sekarang masih teks placeholder kuning.
6. Kad demo dalam `data/cards.json`: tukar ke nombor Danial dan set `"active": true`.
7. **Terma bayaran balik** ditulis oleh AI dan perlu disemak Danial:
   - Tiada pemulangan selepas kad diprogram.
   - Kad rosak diganti dalam 7 hari.
   - Batal sebelum diprogram, wang dipulangkan penuh.

---

## 4. Ekonomi (anggaran, bukan data jualan sebenar)

**Andaian:**
- Fee Stripe: 3% + RM1 setiap transaksi. Sahkan kadar sebenar di akaun Stripe.
- Kerja manual: 10 minit setiap kad, dinilai RM30 sejam (RM5).
- Simpanan untuk kad rosak: 5%.

| | Untung setiap kad | Untung setiap order |
|---|---|---|
| 1 kad RM35 | ~RM20.95 | ~RM21 |
| Pek 3 RM89 | ~RM15.47 | ~RM46 |
| Pek 5 RM139 | ~RM13.77 | ~RM69 |

**Risiko utama:**
- **Kos iklan.** Dalam simulasi, kos untuk dapat seorang pembeli ialah ~RM8.40.
- **Hosting dan support berpanjangan,** sedangkan pelanggan bayar sekali sahaja.
  - Pelan Hobby Vercel tak dibenarkan untuk kegunaan komersial. Pelan Pro sekitar US$20 sebulan.
  - Cadangan: hadkan kemas kini percuma, contohnya 2 kali setahun.
- **Caj pos mungkin tak cukup.** Sahkan RM8 dan RM12 menampung kos sebenar kurier dan pembungkusan.

**Untuk RM1 juta untung (pada RM29, sebelum iklan):** kira-kira 82,000 kad. Kalau kos iklan dikira, kira-kira 268,000 kad. Kesimpulan yang dah dibincang:
- Laluan ke angka besar perlukan **jualan pukal kepada syarikat**, harga lebih tinggi, atau langganan.
- Uji dulu dengan pilot kecil dan kira semula dengan data sebenar.

---

## 5. BRIEF TERBARU (paling penting): "Connect Card | Brief Produk & Sistem Kad"

Sumber: Google Doc `1S7W8xKyca8O4vPsj2UgY69w1hXi73rbbwFWFgBwLUf8`, dengan sub-tajuk "Brief untuk Reka". **"Reka" belum disahkan siapa.** Mungkin pereka atau pembangun yang menerima brief.

### Isi brief
1. **Kad profil digital.** Tap NFC atau scan QR buka profil pemilik: nama, gambar, WhatsApp, pautan sosial dan portfolio. Pemilik boleh ubah profil kemudian tanpa beli atau cetak kad baharu.
2. **Satu design, stok siap sebelum jual.**
   - Design khas Connect Card, berasingan daripada Bina Menu.
   - **Depan:** logo, "Tap atau Scan untuk Profil", QR yang mudah dibaca, dan nombor siri kecil.
   - **Belakang:** boleh kosong.
   - **Jangan cetak** nama, nombor telefon atau pautan sosial pembeli.
   - Dalam satu batch, artwork sama, tapi setiap kad ada **QR dan siri unik**. QR dan NFC pada kad yang sama mesti buka URL tetap yang sama pada domain BinaLab, contohnya **`/c/CC-031`**.
   - Minta sampel kecil daripada pencetak sebelum cetak 100. Siri ialah rujukan inventori, bukan rahsia.
3. **Jual, aktif, guna.**
   - Kad masuk stok dahulu.
   - Masa jual, **admin assign** kad kepada pembeli, **atau** pembeli log masuk dan aktifkan dengan **kod sekali guna** yang diberi berasingan.
   - **QR dan siri yang dicetak tidak boleh digunakan untuk ambil alih kad.**
   - Pemilik isi dan **terbitkan** profil di dashboard.
   - Pelawat tak perlu akaun, dan hanya nampak apa yang pemilik terbitkan.
   - Kad belum aktif, atau profil belum diterbitkan: tunjuk **skrin neutral**, tanpa butiran pemilik dan tanpa akses edit.
4. **Dikongsi dengan Bina Menu.**
   - Satu **projek Supabase BinaLab** dan satu **daftar kad** yang sama.
   - Bina Menu assign kad kepada outlet (dan meja untuk pelan Smart). Connect Card assign kad kepada akaun dan profil pemilik.
   - **Bezakan jenis kad, rekod produk dan polisi akses.**
   - Merayap kekal dalam projek sendiri. Bina Review ialah pilihan masa depan, bukan skop pelancaran.
5. **Jangan cetak URL Supabase pada kad.** Kalau sistem dipindah kelak, kekalkan domain, laluan dan ID kad. Ubah sambungan di belakang URL sahaja, dan uji kad yang dah dijual sebelum tukar sistem.
6. **Serahan pertama:**
   - Mockup muka kad dan tiga skrin: **kad belum aktif**, **profil awam**, **dashboard pemilik**.
   - Pilot: **3 kad dengan 3 akaun ujian berlainan.**
   - **Lulus bila:**
     - tap dan QR pada kad yang sama buka profil yang betul;
     - pemilik boleh tukar pautan WhatsApp tanpa cetak semula;
     - tiada pengguna boleh edit atau ambil alih kad orang lain.
   - Harga, cara cetak dan pakej diputuskan **selepas** ujian.

### Bercanggah dengan kod sedia ada
| Sekarang | Ikut brief |
|---|---|
| `/t/<slug>` → terus WhatsApp | `/c/<SIRI>` → page profil |
| Tiada QR | QR unik dicetak setiap kad |
| Kad diprogram ikut pembeli selepas order | Stok dicetak dahulu, kemudian assign atau aktifkan |
| `data/cards.json` dalam repo | Supabase + auth + dashboard + RLS |
| Borang order kumpul butiran kad | Order beli kad sahaja. Profil diisi di dashboard |
| Harga RM35 dan pek dipaparkan di website | Harga sepatutnya diputuskan selepas pilot. **Tanya Danial** sama ada mahu sembunyikan harga dulu |

**Masih boleh diguna semula:**
- domain `connectcard.binalab.my`
- Stripe Checkout dan pilihan penghantaran
- tema hitam
- footer BinaLab
- halaman polisi (perlu dikemas kini untuk akaun dan profil)

### Cadangan reka bentuk sistem (belum dibina, sahkan dahulu)
**Sebelum mula:** semak projek Supabase BinaLab sedia ada (jadual Bina Menu) dahulu. Belum disemak.

**Jadual dicadangkan:**
- **`cards`** (daftar dikongsi): `id`, `serial` (unik, contoh `CC-031`), `card_type` (`connect` | `bina_menu`), `status` (`stock` | `assigned` | `active` | `disabled`), `batch`, `created_at`.
- **`connect_claims`:** `card_id`, `code_hash` (hash kod sekali guna; jangan simpan teks asal), `used_at`, `expires_at`.
- **`connect_profiles`:** `card_id`, `owner_id` (auth.users), `display_name`, `photo_url`, `whatsapp`, `links` (jsonb), `published` (bool), `updated_at`.

**RLS (polisi akses):**
- Pelawat hanya boleh baca profil yang `published = true` untuk kad `connect` yang `active`, melalui view atau fungsi yang hanya pulangkan medan awam.
- Hanya `owner_id` boleh ubah profil sendiri.
- Tuntut kad hanya melalui fungsi server (RPC atau edge function) yang semak kod sekali guna dan tandakan kod itu sebagai dah digunakan secara atomik.
- Kad Bina Menu tak boleh disentuh oleh pengguna Connect Card.
- Admin assign melalui service role sahaja.

**Laluan web:**
- `/c/<serial>`: profil awam, atau skrin neutral.
- `/aktif`: log masuk dan tuntut kad dengan kod.
- `/dashboard`: edit dan terbitkan profil.
- Admin: jana batch siri, QR dan kod tuntutan.

**Lain-lain:**
- **Gambar profil:** Supabase Storage, dengan had saiz.
- **QR:** jana per siri dan eksport untuk pencetak (contoh: PDF atau SVG per kad, atau CSV untuk cetakan data berubah).
- **Pilot:** 3 kad, 3 akaun ujian. Uji tap dan QR pada iPhone dan Android, tukar WhatsApp, dan cubaan ambil alih kad (mesti gagal).

---

## 6. Rekaan kad yang dah dibuat

- **Draf 1 (biru tua dan koral):** depan "Tap untuk WhatsApp", belakang QR dan profil, dan versi custom nama.
- **Draf 2 (hitam matte, sleek):** pilihan Danial.
  - Gelombang NFC dari garisan halus (macam spot UV), tulisan putih dan perak, "CONNECT CARD" berjarak lebar, font Inter Tight.

Fail PNG dan HTML untuk kedua-dua draf **tidak disimpan dalam repo** (container lama dah ditutup), tetapi Danial ada salinan yang dihantar dalam chat.

**Perlu rekaan baharu ikut brief:** depan dengan logo, "Tap atau Scan untuk Profil", QR dan nombor siri; belakang kosong. Kekalkan gaya hitam draf 2.

**Nota cetakan:**
- Garisan sangat halus atas hitam mungkin hilang dalam cetakan biasa. Pilihan: kelabu gelap biasa, atau spot UV (lebih mahal).
- QR mesti berkontras tinggi. Atas kad hitam, letak QR hitam atas petak putih, atau uji QR putih atas hitam dengan sampel.
- QR unik setiap kad perlukan cetakan data berubah (variable data printing). Tanya kos kepada pencetak.

---

## 7. Projek lain BinaLab yang disentuh dalam sesi ini (untuk rujukan)

- **Bina Order** (`danialrohaizat012-sys/Bina-Order`, Vercel): demo sistem QR order di meja untuk kedai makan, dengan bayaran di kaunter.
  - Fail `index.html` statik, tanpa backend. Data dalam localStorage dan BroadcastChannel.
  - 4 skrin: Pelanggan (`?meja=N`), Dapur, Kaunter, Urus Menu.
  - 5 template UI, Happy Hour dengan potongan % atau RM, muat naik gambar menu, dan `qr.html` untuk cetak QR meja.
  - Lihat `AUDIT.md` dalam repo itu untuk senarai kerja sebelum produksi (Supabase, token meja, log masuk staf).
- **Produk lain BinaLab:** Bina Menu, Bina Review, Merayap. Tiada butiran dalam sesi ini.

---

## 8. Soalan terbuka untuk Danial

1. Siapa "Reka" dalam brief? Adakah AI yang menyambung kerja ini yang perlu buat serahan pertama?
2. Projek Supabase BinaLab: nama projek, dan jadual Bina Menu sedia ada.
3. Sembunyikan harga dan pek di website sehingga pilot selesai?
4. Emel dan nombor WhatsApp BinaLab untuk page polisi.
5. Kos sebenar pos (kurier + bungkusan) ke Semenanjung dan Sabah/Sarawak.
6. Polisi kemas kini profil dan tempoh hosting yang dijanjikan kepada pembeli.
7. Format siri: `CC-031` (3 digit) cukup? Cadangan: `CC-0001` untuk ruang lebih.

---

## 9. Cara bekerja dengan Danial

- Tulis dalam Bahasa Melayu yang mudah. Beri cadangan yang jelas, bukan senarai panjang pilihan.
- Bezakan **keputusan semasa**, **andaian simulasi** dan **cadangan yang belum diuji**.
- Beritahu terus terang apa yang dah diuji dan apa yang belum. Contohnya, Stripe sebenar belum diuji.
- Untuk perubahan kod: commit kecil dengan mesej yang jelas, dan pastikan `npm test` lulus.
