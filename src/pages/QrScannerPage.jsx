import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { QrCode, ArrowLeft, Camera, CheckCircle2, AlertCircle } from 'lucide-react';

function QrScannerPage() {
  const navigate = useNavigate();
  const [scanResult, setScanResult] = useState('');

  useEffect(() => {
    let scanner = null;
    try {
      scanner = new Html5QrcodeScanner('qr-reader', { 
        fps: 10, 
        qrbox: { width: 250, height: 250 } 
      }, false);

      scanner.render(
        (decodedText) => {
          setScanResult(decodedText);
          if (scanner) {
            scanner.clear().catch(() => {});
          }
          handleDecodedUrl(decodedText);
        },
        (error) => {
          // Sessizce okuma hatalarını yut
        }
      );
    } catch (err) {
      console.warn("Kamera başlatma hatası veya izin eksik:", err);
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(() => {});
      }
    };
  }, [navigate]);

  const handleDecodedUrl = (urlText) => {
    try {
      if (urlText.includes('breakdown-create') || urlText.includes('equipmentId=')) {
        const url = new URL(urlText);
        const eqId = url.searchParams.get('equipmentId') || '1';
        navigate(`/job-requests?equipmentId=${eqId}`);
      } else if (urlText.includes('/equipment/')) {
        const parts = urlText.split('/equipment/');
        const eqId = parts[1] || '1';
        navigate(`/equipment/${eqId}`);
      } else {
        navigate('/job-requests');
      }
    } catch (e) {
      navigate('/job-requests');
    }
  };

  const handleSimulateScan = (eqId) => {
    const mockUrl = `http://localhost:5173/breakdown-create?equipmentId=${eqId}`;
    setScanResult(mockUrl);
    handleDecodedUrl(mockUrl);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-xl mx-auto">
      
      {/* Üst Geri Butonu */}
      <div className="flex justify-between items-center">
        <button 
          onClick={() => navigate('/dashboard')} 
          className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
        >
          <ArrowLeft size={18} />
          <span>Komuta Merkezine Dön</span>
        </button>
      </div>

      {/* QR Okutma Ana Kartı */}
      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-xl text-center space-y-5">
        <div className="inline-flex p-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-full border border-indigo-200 dark:border-indigo-500/20 shadow-inner">
          <Camera size={36} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">QR Kod İle Arıza Kaydı Aç</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Makine üzerindeki etiketi kameraya gösterin veya simüle edin.</p>
        </div>

        {/* HTML5 QR Reader Container */}
        <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 overflow-hidden">
          <div id="qr-reader" className="w-full text-slate-600 dark:text-slate-400 text-xs"></div>
        </div>

        {/* Simülasyon Butonları (Kamera olmayan cihazlar için) */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Hızlı QR Okuma Simülatörü</p>
          <div className="grid grid-cols-3 gap-2">
            <button 
              onClick={() => handleSimulateScan('1')}
              className="bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-xl text-xs font-medium transition-colors"
            >
              Makine #1 QR
            </button>
            <button 
              onClick={() => handleSimulateScan('171')}
              className="bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-xl text-xs font-medium transition-colors"
            >
              Konveyör #171 QR
            </button>
            <button 
              onClick={() => handleSimulateScan('124')}
              className="bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-xl text-xs font-medium transition-colors"
            >
              Pres #124 QR
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}

export default QrScannerPage;