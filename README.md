# Akıllı Bakım Yönetim Sistemi – Frontend

React ile yazılmış web arayüzü. Kullanıcı giriş yapar; ekipmanları, arızaları, iş taleplerini, stok durumunu, periyodik bakımları ve makinelerin kalan ömür (RUL) tahminlerini buradan yönetir. Tüm veriyi backend'in REST API'sinden alır.

> Sistemin diğer parçaları: [`bakim-yonetim-backend`](https://github.com/iklime/bakim-yonetim-backend) (Spring Boot API) ve [`bakim-yonetim-ml`](https://github.com/iklime/bakim-yonetim-ml) (RUL tahmin servisi).

## Teknolojiler

| Teknoloji | Kullanım amacı |
| --- | --- |
| React 19 | Bileşen tabanlı arayüz |
| Vite 8 | Geliştirme sunucusu ve derleme |
| React Router 7 | Sayfa yönlendirme, korumalı rotalar |
| Axios | Backend'e HTTP istekleri |
| Tailwind CSS 4 | Stil, açık/koyu tema |
| Recharts | Rapor grafikleri |
| lucide-react | İkonlar |
| html5-qrcode | Kamerayla ekipman QR kodu okuma |

## Gereksinimler

- Node.js 20.19+ veya 22.12+ ve npm (Vite 8'in gereksinimi)
- Çalışan backend: `http://localhost:8080/api`

## Kurulum ve çalıştırma

```bash
npm install
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır.

Backend adresi `.env` dosyasından okunur. Dosya yoksa varsayılan `http://localhost:8080/api` kullanılır:

```
VITE_API_BASE_URL=http://localhost:8080/api
```

Üretim için derlemek:

```bash
npm run build
```

Derlenmiş dosyalar `dist/` klasörüne yazılır.

> Backend CORS ayarı yalnızca `http://localhost:5173` adresine izin verir. Frontend'i başka bir portta çalıştırırsanız backend'deki CORS ayarını da güncelleyin.

## Sayfalar

| Sayfa | Yol | İçerik |
| --- | --- | --- |
| Giriş | `/login` | Kullanıcı kodu + e-postaya gelen doğrulama koduyla giriş |
| Dashboard & ML | `/dashboard` | Özet kartlar, canlı sensör verileri, RUL analizi, yaklaşan periyodik bakımlar |
| İş İstekleri & Arıza | `/job-requests` | İş talepleri ve arıza bildirimleri, onay akışı, Excel'e aktarma |
| Kritik Stok | `/stock` | Yedek parçalar, stok hareketleri, Excel'e aktarma |
| Periyodik Bakım | `/periodic` | Periyodik kontrol planları |
| Ekipmanlar & QR | `/equipment` | Ekipman listesi, ekleme/düzenleme, QR kodu |
| Ekipman Detayı | `/equipment/:id` | Bir ekipmanın arıza ve bakım geçmişi |
| QR Kod Okut | `/qr-scanner` | Kamerayla QR okutup ekipmana gitme |
| Raporlar & Analiz | `/reports` | Grafikler, tarih aralığına göre Excel raporları |
| Bakım Geçmişi | `/maintenance-records` | Tamamlanan bakım kayıtları |
| Admin Paneli | `/admin` | Kullanıcı, bölüm ve tesis yönetimi (yalnızca ADMIN) |

## Oturum yönetimi

- Girişte backend'den gelen JWT ve kullanıcı bilgisi `localStorage`'a yazılır; `AuthContext` kullanıcıyı uygulama genelinde paylaşır.
- `services/axiosInstance.js`, backend'e giden her isteğe `Authorization: Bearer <token>` başlığını ekler.
- Backend 401 dönerse (token süresi dolmuş veya geçersiz) oturum temizlenir ve kullanıcı `/login` sayfasına yönlendirilir.
- Giriş yapmamış kullanıcı korumalı bir sayfaya gitmeye çalışırsa `/login` sayfasına, ADMIN olmayan kullanıcı `/admin` sayfasına gitmeye çalışırsa Dashboard'a yönlendirilir.

Frontend'deki kontroller kullanıcı deneyimi içindir; asıl yetki kontrolü backend'de yapılır.

## Klasör yapısı

```
src/
├── pages/        # Sayfa bileşenleri
├── components/   # Ortak bileşenler (MainLayout, NotificationBell)
├── context/      # AuthContext, ThemeContext
├── services/     # Axios istemcisi (token ve hata yönetimi)
├── assets/       # Görseller
├── App.jsx       # Rotalar
└── main.jsx
```

## Ekip

- Sinan Sarıtaş
- İklime Hatun Kurt

İnternet Programlama dersi dönem projesi, 2026.
