import React, { useState, useEffect } from 'react';
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { Loader2, TrendingUp, AlertTriangle, Package, Activity, Download, Calendar } from 'lucide-react';
import axiosInstance from '../services/axiosInstance';

const ReportsPage = () => {
  const [loading, setLoading] = useState(true);
  const [workRequestData, setWorkRequestData] = useState([]);
  const [topBreakdowns, setTopBreakdowns] = useState([]);
  const [criticalStocks, setCriticalStocks] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const [wrRes, topRes, stockRes, sumRes] = await Promise.all([
          axiosInstance.get('/analytics/work-requests'),
          axiosInstance.get('/analytics/top-breakdowns'),
          axiosInstance.get('/analytics/critical-stocks'),
          axiosInstance.get('/dashboard/summary')
        ]);
        
        setWorkRequestData(wrRes.data);
        setTopBreakdowns(topRes.data);
        setCriticalStocks(stockRes.data);
        setSummary(sumRes.data);
      } catch (err) {
        console.error("Analiz verileri çekilirken hata:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const handleDownload = async (type) => {
    try {
      setIsDownloading(true);
      let endpoint = '';
      let filename = '';
      if (type === 'work-requests') {
        endpoint = `/reports/is-istekleri/excel?baslangicTarihi=${startDate}&bitisTarihi=${endDate}`;
        filename = `Is_Istekleri_${startDate}_${endDate}.xlsx`;
      } else if (type === 'breakdowns') {
        endpoint = `/reports/arizalar/excel?baslangicTarihi=${startDate}&bitisTarihi=${endDate}`;
        filename = `Arizalar_${startDate}_${endDate}.xlsx`;
      } else if (type === 'stocks') {
        endpoint = `/reports/stok/excel`;
        filename = `Kritik_Stok_${new Date().toISOString().split('T')[0]}.xlsx`;
      }

      const res = await axiosInstance.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Rapor indirilirken hata oluştu: " + (err.response?.data?.message || err.message));
    } finally {
      setIsDownloading(false);
    }
  };

  const COLORS = ['#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6', '#3b82f6'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <Loader2 className="animate-spin text-indigo-500" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Raporlar ve Analizler</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Fabrika geneli bakım ve arıza istatistikleri
          </p>
        </div>
        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 flex items-center shadow-sm backdrop-blur-xl gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-2 border-r border-slate-200 dark:border-slate-800">
            <Calendar size={16} className="text-slate-400" />
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent border-none outline-none text-sm text-slate-700 dark:text-slate-300 w-32 focus:ring-0"
            />
            <span className="text-slate-300">-</span>
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent border-none outline-none text-sm text-slate-700 dark:text-slate-300 w-32 focus:ring-0"
            />
          </div>
          <button 
            onClick={() => handleDownload('work-requests')} 
            disabled={isDownloading}
            className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400 dark:hover:bg-indigo-500/20 rounded-xl transition flex items-center gap-1"
          >
            <Download size={14} /> İş İstekleri
          </button>
          <button 
            onClick={() => handleDownload('breakdowns')} 
            disabled={isDownloading}
            className="px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 rounded-xl transition flex items-center gap-1"
          >
            <Download size={14} /> Arızalar
          </button>
          <button 
            onClick={() => handleDownload('stocks')} 
            disabled={isDownloading}
            className="px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 rounded-xl transition flex items-center gap-1"
          >
            <Download size={14} /> Stok Raporu
          </button>
        </div>
      </div>

      {/* ── ÖZET KARTLARI ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl flex items-center gap-4">
          <div className="p-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl">
            <AlertTriangle size={32} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Aktif Arızalar</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{summary?.toplamAktifAriza || 0}</h3>
          </div>
        </div>

        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl flex items-center gap-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl">
            <Package size={32} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Kritik Stoklar</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{summary?.kritikStokMalzemeSayisi || 0}</h3>
          </div>
        </div>

        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl flex items-center gap-4">
          <div className="p-4 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl">
            <Activity size={32} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Riskli Makineler</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{summary?.yuksekRiskliMakineSayisi || 0}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        
        {/* ── İŞ İSTEKLERİ DAĞILIMI (PASTA GRAFİK) ── */}
        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-indigo-500" />
            İş İstekleri Durum Dağılımı
          </h2>
          <div className="h-80">
            {workRequestData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={workRequestData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                    label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {workRequestData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">Veri bulunamadı.</div>
            )}
          </div>
        </div>

        {/* ── EN ÇOK ARIZA YAPAN MAKİNELER (SÜTUN GRAFİK) ── */}
        <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
            <AlertTriangle size={20} className="text-rose-500" />
            En Çok Arıza Kaydı Açılan Makineler
          </h2>
          <div className="h-80">
            {topBreakdowns.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topBreakdowns} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" opacity={0.2} />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar dataKey="value" name="Arıza Sayısı" radius={[0, 8, 8, 0]}>
                    {topBreakdowns.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">Veri bulunamadı.</div>
            )}
          </div>
        </div>
      </div>

      {/* ── KRİTİK STOK LİSTESİ ── */}
      <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-xl mt-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
          <Package size={20} className="text-amber-500" />
          En Acil Kritik Stok Uyarıları (İlk 10)
        </h2>
        {criticalStocks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-100/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold rounded-l-xl">Malzeme Adı</th>
                  <th className="py-3 px-4 font-semibold text-center">Mevcut Miktar</th>
                  <th className="py-3 px-4 font-semibold text-center">Kritik Seviye</th>
                  <th className="py-3 px-4 font-semibold text-center rounded-r-xl">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50">
                {criticalStocks.map((stock, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-white">{stock.name}</td>
                    <td className="py-3 px-4 text-center font-bold text-rose-500">{stock.mevcut}</td>
                    <td className="py-3 px-4 text-center text-slate-500">{stock.kritik}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex px-2 py-1 text-[10px] font-bold uppercase rounded-full bg-rose-500/10 text-rose-500">
                        KRİTİK
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center text-slate-500 dark:text-slate-400 py-8">
            Kritik seviyede malzeme bulunmamaktadır.
          </div>
        )}
      </div>

    </div>
  );
};

export default ReportsPage;
