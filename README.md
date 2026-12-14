# Akıllı Bakım Yönetim Sistemi – Frontend

React ile yazılmış web arayüzü. Kullanıcı giriş yapar; ekipmanları, arızaları, stok durumunu ve arıza tahminlerini buradan yönetir. Tüm veriyi backend'in REST API'sinden alır.

> Sistemin diğer parçaları: `backend/` (Spring Boot API) ve `ml-service/` (arıza tahmin servisi).

## Teknolojiler

| Teknoloji | Kullanım amacı |
| --- | --- |
| React 19 | Bileşen tabanlı arayüz |
| Vite | Geliştirme sunucusu ve derleme |
| React Router 7 | Sayfa yönlendirme, korumalı rotalar |
| Axios | Backend'e HTTP istekleri |

## Gereksinimler

- Node.js `<sürüm, ör. 20+>` ve npm
- Çalışan backend: `http://localhost:8080/api`

## Kurulum ve çalıştırma

```bash
npm install
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır.

Üretim için derlemek:

```bash
npm run build
```

Derlenmiş dosyalar `dist/` klasörüne yazılır.

> Backend CORS ayarı yalnızca `http://localhost:5173` adresine izin verir. Frontend'i başka bir portta çalıştırırsanız backend'deki CORS ayarını da güncelleyin.

## Sayfalar

| Sayfa | İçerik |
| --- | --- |
| Login | Kullanıcı girişi |
| Dashboard | Ekipman durumları, açık arızalar, yaklaşan kontroller, bildirimler |
| Ekipman Listesi | Tüm ekipmanlar, ekleme ve düzenleme |
| Ekipman Detayı | Bir ekipmanın arıza ve bakım geçmişi |
| Arızalar | Arıza raporları |
| Stok | Yedek parçalar ve stok hareketleri |
| Tahminler | Sensör değerleriyle arıza olasılığı tahmini |

## Oturum yönetimi

- Girişte backend'den gelen JWT, `AuthContext` içinde tutulur.
- Backend'e giden isteklere `Authorization: Bearer <token>` başlığı eklenir.
- Giriş yapmamış kullanıcı korumalı bir sayfaya gitmeye çalışırsa `/login` sayfasına yönlendirilir.

Frontend'deki kontroller kullanıcı deneyimi içindir; asıl yetki kontrolü backend'de yapılır.

## Klasör yapısı

```
src/
├── <pages/>        # Sayfa bileşenleri
├── <components/>   # Ortak bileşenler
├── <context/>      # AuthContext
├── <api/>          # Axios istemcisi ve istek fonksiyonları
└── main.jsx
```

> Klasör adlarını projedeki gerçek yapıya göre düzenleyin.

## Ekip

- Sinan Sarıtaş
- İklime Hatun Kurt

İnternet Programlama dersi dönem projesi, 2026.
