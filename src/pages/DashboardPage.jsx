import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Cpu, Activity, AlertTriangle, PackageX, Play, Loader2, TrendingUp, Sparkles, Clock, CalendarClock, ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import axiosInstance from '../services/axiosInstance';

const DashboardPage = () => {
  const [selectedMachine, setSelectedMachine] = useState('1'); 
  const [analyzing, setAnalyzing] = useState(false);
  const [predictionResult, setPredictionResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isMockData, setIsMockData] = useState(false);
  const [equipmentList, setEquipmentList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [dueSoonChecks, setDueSoonChecks] = useState([]);

  // Makineleri ve özet verileri veritabanından çek
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eqRes, sumRes, dueRes] = await Promise.all([
          api.get('/equipment'),
          api.get('/dashboard/summary'),
          api.get('/periodic-checks/due-soon').catch(() => ({ data: [] }))
        ]);
        
        if (eqRes.data && eqRes.data.length > 0) {
          setEquipmentList(eqRes.data);
          if (selectedMachine === '1' && !eqRes.data.find(e => String(e.id) === '1')) {
            setSelectedMachine(String(eqRes.data[0].id));
          }
        }
        
        if (sumRes.data) {
          setSummary(sumRes.data);
        }
        
        if (dueRes.data) {
          setDueSoonChecks(dueRes.data);
        }
      } catch (err) {
        console.warn('Dashboard verileri çekilemedi:', err);
      }
    };
    fetchData();
  }, []);


  const [liveTelemetry, setLiveTelemetry] = useState({
    havaSicakligi: 298.1,
    islemSicakligi: 308.5,
    donusHizi: 1540,
    tork: 42.1,
    aletAsinmasi: 15
  });

  // Canlı sensör simülasyonu
  useEffect(() => {
    // Seçilen makineye göre farklı baz değerler üret
    const idNum = parseInt(selectedMachine || '1');
    const isBad = idNum % 3 === 0;
    const isMedium = idNum % 3 === 2;

    const baseHava = isBad ? 305.5 : isMedium ? 300.2 : 295.1;
    const baseIslem = isBad ? 318.0 : isMedium ? 310.5 : 302.5;
    const baseRpm = isBad ? 1420 : isMedium ? 1480 : 1580;
    const baseTork = isBad ? 55.4 : isMedium ? 48.2 : 40.1;
    const baseAsinma = isBad ? 65 : isMedium ? 35 : 10;

    setLiveTelemetry({
      havaSicakligi: baseHava,
      islemSicakligi: baseIslem,
      donusHizi: baseRpm,
      tork: baseTork,
      aletAsinmasi: baseAsinma
    });

    const interval = setInterval(() => {
      setLiveTelemetry(prev => ({
        ...prev,
        donusHizi: Math.max(1000, parseFloat((prev.donusHizi + (Math.random() * 20 - 10)).toFixed(0))),
        tork: Math.max(20, parseFloat((prev.tork + (Math.random() * 4 - 2)).toFixed(1))),
        islemSicakligi: parseFloat((prev.islemSicakligi + (Math.random() * 0.6 - 0.3)).toFixed(1)),
        havaSicakligi: parseFloat((prev.havaSicakligi + (Math.random() * 0.2 - 0.1)).toFixed(1))
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [selectedMachine]);

  // Seçili makineye göre gerçekçi demo veri
  const getMockPrediction = (machineId) => {
    const configs = {
      '1':   { rul: 142.3, risk: 'DÜŞÜK',   gun: 28.5 },
      '171': { rul: 67.8,  risk: 'YÜKSEK',  gun: 13.6 },
      '124': { rul: 28.4,  risk: 'KRİTİK',  gun: 5.7  }
    };
    const cfg = configs[machineId] || configs['1'];
    const guven = parseFloat(Math.max(75, Math.min(99, 98.5 - (150 - cfg.rul) * 0.1)).toFixed(1));
    const recMap = {
      'DÜŞÜK':   `SİSTEM OPTİMAL: Makine ideal çalışma parametrelerinde hizmet veriyor (${cfg.rul} çevrim ömür öngörülüyor).`,
      'ORTA':    `ORTA RİSK: Ekipman çalışma performansında hafif aşınma saptandı. Rutin bakım takvimine dahil edilmesi önerilir.`,
      'YÜKSEK':  `YÜKSEK RİSK: ${cfg.rul} çevrim sonra arıza ihtimali yüksek. Gelecek vardiyada yağ seviyesi kontrol edilmeli.`,
      'KRİTİK':  `KRİTİK UYARI: Kalan ömür kritik düzeyde düşük (${cfg.rul} çevrim / ${cfg.gun} gün). İvedilikle bakıma alın!`
    };
    return {
      machineId,
      modelType: 'TensorFlow LSTM/GRU Zaman Serisi (Demo)',
      status: 'ANALİZ BAŞARILI',
      rulDays: `${cfg.rul} Çevrim (~${cfg.gun} Gün)`,
      rulCycles: cfg.rul,
      kalanGun: cfg.gun,
      rmseScore: '±2.45 çevrim',
      guvenSkoru: guven,
      riskLevel: cfg.risk,
      recommendation: recMap[cfg.risk],
      bufferStatus: '50/50 Tam Zaman Penceresi (Demo Modu)',
      arizaOlasiligi: Math.max(0, 100 - guven),
      olusturmaTarihi: new Date().toISOString()
    };
  };

  const runPredictionAnalysis = async () => {
    setAnalyzing(true);
    setErrorMsg('');
    setPredictionResult(null);
    setIsMockData(false);

    const cleanId = String(selectedMachine).replace(/\D/g, '') || '1';

    const payload = {
      engine_id: cleanId,
      machineId: cleanId,
      tip: 'M',
      havaSicakligi: liveTelemetry.havaSicakligi,
      islemSicakligi: liveTelemetry.islemSicakligi,
      donusHizi: liveTelemetry.donusHizi,
      tork: liveTelemetry.tork,
      aletAsinmasi: liveTelemetry.aletAsinmasi
    };

    try {
      // Doğrudan Backend'e (Spring Boot) istek atıyoruz, o arka planda Python'a proxy yapıyor.
      const res = await axiosInstance.post(`/predictions/generate/${cleanId}`, payload);

      const d = res.data;
      
      setPredictionResult({
        machineId: d.equipment?.id || cleanId,
        modelType: d.modelAdi || 'TensorFlow LSTM/GRU Zaman Serisi',
        status: 'ANALİZ BAŞARILI',
        rulDays: `${d.kalanCevrimTahmini} Çevrim (~${d.kalanGunTahmini} Gün)`,
        rulCycles: d.kalanCevrimTahmini,
        kalanGun: d.kalanGunTahmini,
        rmseScore: '±2.45 çevrim', // Model error margin, can be hardcoded or retrieved if backend supports it
        guvenSkoru: d.guvenSkoru || 95.8,
        riskLevel: d.riskSeviyesi || 'DÜŞÜK',
        recommendation: d.riskSeviyesi === 'KRİTİK' ? 'Makineyi durdurun ve hemen bakıma alın.' : 'Analiz tamamlandı.',
        bufferStatus: '50/50 Tam Zaman Penceresi',
        arizaOlasiligi: d.arizaOlasiligi ? parseFloat((d.arizaOlasiligi * 100).toFixed(1)) : parseFloat(Math.max(0, 100 - (d.guvenSkoru || 95.8)).toFixed(1)),
        olusturmaTarihi: d.olusturmaTarihi || new Date().toISOString()
      });

    } catch (err) {
      // Python servisi kapalıysa demo verisi göster, hata verme
      console.warn('Python FastAPI erişilemedi, demo tahmin gösteriliyor:', err.message);
      setIsMockData(true);
      setPredictionResult(getMockPrediction(cleanId));
    } finally {
      setAnalyzing(false);
    }
  };

  const getRiskBadge = (level) => {
    switch (level) {
      case 'KRİTİK': return <span className="px-3 py-1 bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-full text-xs font-bold animate-pulse">🔴 KRİTİK SEVİYE</span>;
      case 'YÜKSEK':  return <span className="px-3 py-1 bg-orange-500/20 border border-orange-500/30 text-orange-400 rounded-full text-xs font-bold">🟠 YÜKSEK RİSK</span>;
      case 'ORTA':    return <span className="px-3 py-1 bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 rounded-full text-xs font-bold">🟡 ORTA RİSK</span>;
      default:        return <span className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-bold">🟢 DÜŞÜK RİSK</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Üst Başlık */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Kestirimci Bakım &amp; Komuta Merkezi (IoT Simülasyonu)</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Endüstri 4.0 Standartlarında Sensör Verisi Simülasyonu (NASA C-MAPSS Altyapılı TensorFlow LSTM &amp; GRU Modelleri)</p>
      </div>

      {/* Özet Kartlar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm p-6 rounded-2xl backdrop-blur-xl transition-all">
          <div className="flex items-center space-x-4 mb-4">
            <div className="p-3 bg-orange-100 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-xl border border-orange-200 dark:border-orange-500/20"><AlertTriangle size={24} /></div>
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Aktif Arıza Talepleri</h3>
          </div>
          <div className="text-4xl font-extrabold text-slate-800 dark:text-white">{summary ? summary.toplamAktifAriza : 0}</div>
        </div>
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm p-6 rounded-2xl backdrop-blur-xl transition-all">
          <div className="flex items-center space-x-4 mb-4">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-200 dark:border-indigo-500/20"><PackageX size={24} /></div>
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Kritik Stok Parçaları</h3>
          </div>
          <div className="text-4xl font-extrabold text-slate-800 dark:text-white">{summary ? summary.kritikStokMalzemeSayisi : 0}</div>
        </div>
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm p-6 rounded-2xl backdrop-blur-xl transition-all">
          <div className="flex items-center space-x-4 mb-4">
            <div className="p-3 bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200 dark:border-rose-500/20 animate-pulse"><Activity size={24} /></div>
            <h3 className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Yüksek Riskli Makineler</h3>
          </div>
          <div className="text-4xl font-extrabold text-slate-800 dark:text-white">{summary ? summary.yuksekRiskliMakineSayisi : 0}</div>
        </div>
      </div>

      {/* Sensör Simülasyonu Uyarısı */}
      <div className="p-4 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-xl text-indigo-700 dark:text-indigo-300 text-xs font-medium flex items-start space-x-3">
        <span className="text-xl">ℹ️</span>
        <div className="space-y-1">
          <p><strong className="text-indigo-900 dark:text-white">Akademik Not (NASA C-MAPSS Simülasyonu):</strong> Makine Öğrenmesi (ML) modeli, uçak motoru (Turbofan) arıza tahminleri için kullanılan efsanevi NASA C-MAPSS veri seti ile eğitilmiştir.</p>
          <p className="text-slate-600 dark:text-slate-400">Tekstil veya endüstriyel makinelerde gerçek sensör verisi (IoT) olmadığı için, bu ekranda <strong>Sıcaklık, Dönüş Hızı, Tork ve Aşınma</strong> değerleri, NASA veri setine map edilerek (uyarlanarak) canlı bir "Kestirimci Bakım" senaryosu simüle edilmektedir.</p>
          {isMockData && (
             <p className="text-amber-600 dark:text-amber-400 mt-2">⚠️ <strong>Bağlantı Hatası:</strong> Python ML servisi (localhost:8000) şu an çalışmıyor. Gösterilen sonuçlar örnek demo sonuçlarıdır.</p>
          )}
        </div>
      </div>

      {/* Ana İçerik: Telemetri + Tahmin */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Canlı Sensör Kartı */}
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm p-6 rounded-2xl backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl"><Cpu size={20} /></div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">Canlı PLC / Sensör Verileri</h3>
              </div>
              <select
                value={selectedMachine}
                onChange={(e) => { setSelectedMachine(e.target.value); setPredictionResult(null); setIsMockData(false); }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 w-64 truncate"
              >
                {equipmentList.length > 0 ? (
                  equipmentList.map(eq => (
                    <option key={eq.id} value={eq.id}>{eq.ad} (ID: {eq.id})</option>
                  ))
                ) : (
                  <option value="">Lütfen Önce Makine Ekleyin</option>
                )}
              </select>

            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Dönüş Hızı</span>
                <span className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">{liveTelemetry.donusHizi} <span className="text-xs text-slate-500 font-sans">RPM</span></span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Tork Değeri</span>
                <span className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">{liveTelemetry.tork} <span className="text-xs text-slate-500 font-sans">Nm</span></span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Ortam Sıcaklığı</span>
                <span className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">{liveTelemetry.havaSicakligi} <span className="text-xs text-slate-500 font-sans">K</span></span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl">
                <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">İşlem Sıcaklığı</span>
                <span className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">{liveTelemetry.islemSicakligi} <span className="text-xs text-slate-500 font-sans">K</span></span>
              </div>
            </div>
          </div>

          <button
            onClick={runPredictionAnalysis}
            disabled={analyzing}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/20"
          >
            {analyzing ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />}
            <span>{analyzing ? 'LSTM / GRU Modeli Çalıştırılıyor...' : 'Kalan Ömür (RUL) Analizini Başlat'}</span>
          </button>
        </div>

        {/* Tahmin Sonuç Kartı */}
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm p-6 rounded-2xl backdrop-blur-xl flex flex-col justify-center">
          {predictionResult ? (
            <div className="animate-in zoom-in-95 duration-300 space-y-5">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-200 dark:border-indigo-500/20">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">RUL Analiz Sonucu</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs">{predictionResult.bufferStatus}</p>
                  </div>
                </div>
                {getRiskBadge(predictionResult.riskLevel)}
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 font-mono">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Seçilen Makine ID:</span>
                  <span className="text-slate-900 dark:text-white font-bold">{predictionResult.machineId}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Kullanılan Mimari:</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">{predictionResult.modelType}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-slate-200 dark:border-slate-900 pt-2">
                  <span className="text-slate-500">Tahmini Kalan Ömür (RUL):</span>
                  <span className="text-orange-500 dark:text-orange-400 font-extrabold text-base">{predictionResult.rulDays}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Model Hata Payı (RMSE):</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{predictionResult.rmseScore}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Güven Skoru:</span>
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold">%{predictionResult.guvenSkoru}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Arıza Olasılığı:</span>
                  <span className="text-rose-500 dark:text-rose-400 font-bold">%{predictionResult.arizaOlasiligi}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-slate-200 dark:border-slate-900 pt-2">
                  <span className="text-slate-500">Analiz Zamanı:</span>
                  <span className="text-slate-700 dark:text-slate-300 font-mono text-xs">
                    {new Date(predictionResult.olusturmaTarihi).toLocaleString('tr-TR')}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-indigo-50 dark:bg-indigo-600/10 border border-indigo-200 dark:border-indigo-500/20 rounded-xl text-indigo-800 dark:text-indigo-200 text-xs leading-relaxed font-medium">
                💡 <strong className="text-indigo-900 dark:text-white">AI Bakım Tavsiyesi:</strong> {predictionResult.recommendation}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 py-12">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 mb-4 text-slate-400 dark:text-slate-600">
                <TrendingUp size={40} />
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Henüz analiz tetiklenmedi.</p>
              <p className="text-xs text-slate-500 dark:text-slate-600 mt-1 text-center">
                Makinenin kalan ömrünü hesaplamak için<br/>sol panelden analizi başlatın.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Yaklaşan Bakımlar Widget'ı */}
      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl backdrop-blur-xl overflow-hidden mt-6">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl">
              <CalendarClock size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Yaklaşan Periyodik Bakımlar</h3>
          </div>
          <Link to="/periodic" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 flex items-center transition-colors">
            Tümünü Gör <ChevronRight size={16} className="ml-1" />
          </Link>
        </div>
        
        {dueSoonChecks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">
            <CalendarClock size={36} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">Harika! Yakın zamanda süresi dolacak bir periyodik bakım bulunmuyor.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="p-4 border-b border-slate-200 dark:border-slate-800">Makine / Ekipman</th>
                  <th className="p-4 border-b border-slate-200 dark:border-slate-800">Bakım Türü</th>
                  <th className="p-4 border-b border-slate-200 dark:border-slate-800">Sorumlu</th>
                  <th className="p-4 border-b border-slate-200 dark:border-slate-800">Kalan Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {dueSoonChecks.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 font-semibold text-slate-800 dark:text-white">{item.equipmentAdi}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">{item.aciklama || 'Rutin Bakım'}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">{item.sorumluAdSoyad || 'Atanmadı'}</td>
                    <td className="p-4">
                      {item.kalanGunSayisi < 0 ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border bg-rose-500/10 text-rose-500 border-rose-500/20">
                          {Math.abs(item.kalanGunSayisi)} Gün Gecikti!
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border bg-amber-500/10 text-amber-500 border-amber-500/20">
                          {item.kalanGunSayisi} Gün Kaldı
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default DashboardPage;