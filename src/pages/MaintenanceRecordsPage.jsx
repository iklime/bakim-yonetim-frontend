import React, { useState, useEffect } from 'react';
import { Loader2, Search, Filter, Calendar as CalendarIcon, User, Wrench, ShieldCheck } from 'lucide-react';
import axiosInstance from '../services/axiosInstance';

const MaintenanceRecordsPage = () => {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  
  // Filtreler
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTechnician, setSelectedTechnician] = useState('all');
  
  // Benzersiz teknisyenleri bulmak için
  const [technicians, setTechnicians] = useState([]);

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/maintenance-records');
      const data = res.data || [];
      
      // Tarihe göre yeninden eskiye sırala
      const sortedData = data.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
      
      setRecords(sortedData);
      
      // Teknisyen listesini oluştur
      const techs = new Set();
      data.forEach(r => {
        if (r.teknisyenName && r.teknisyenName !== 'Atanmadı') {
          techs.add(r.teknisyenName);
        }
      });
      setTechnicians(Array.from(techs).sort());
      
    } catch (err) {
      console.error("Bakım geçmişi yüklenirken hata oluştu:", err);
    } finally {
      setLoading(false);
    }
  };

  // Filtreleme Lojiği
  const filteredRecords = records.filter(record => {
    // Arama (Ekipman adı veya açıklama)
    const matchesSearch = 
      record.equipmentName?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      record.aciklama?.toLowerCase().includes(searchQuery.toLowerCase());
      
    // Teknisyen filtresi
    const matchesTech = selectedTechnician === 'all' || record.teknisyenName === selectedTechnician;
    
    // Tarih filtresi
    let matchesDate = true;
    if (startDate || endDate) {
      const recordDate = new Date(record.tarih);
      recordDate.setHours(0,0,0,0);
      
      if (startDate) {
        const sDate = new Date(startDate);
        sDate.setHours(0,0,0,0);
        if (recordDate < sDate) matchesDate = false;
      }
      
      if (endDate) {
        const eDate = new Date(endDate);
        eDate.setHours(0,0,0,0);
        if (recordDate > eDate) matchesDate = false;
      }
    }
    
    return matchesSearch && matchesTech && matchesDate;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
            <Wrench className="text-indigo-500" />
            Tüm Bakım Geçmişi
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Fabrikadaki tüm makinelerin tamamlanmış bakım ve arıza kayıtları.
          </p>
        </div>
      </div>

      {/* ── FİLTRELER ── */}
      <div className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-xl flex flex-col lg:flex-row gap-4 items-end">
        
        <div className="flex-1 w-full relative">
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Arama</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16}/>
            <input 
              type="text" 
              placeholder="Ekipman veya açıklama ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl py-2 pl-9 pr-4 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
            />
          </div>
        </div>

        <div className="w-full lg:w-48">
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            <User size={12} className="inline mr-1"/> Teknisyen
          </label>
          <select 
            value={selectedTechnician}
            onChange={(e) => setSelectedTechnician(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
          >
            <option value="all">Tümü</option>
            {technicians.map(tech => (
              <option key={tech} value={tech}>{tech}</option>
            ))}
          </select>
        </div>

        <div className="w-full lg:w-40">
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            <CalendarIcon size={12} className="inline mr-1"/> Başlangıç
          </label>
          <input 
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="w-full lg:w-40">
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            <CalendarIcon size={12} className="inline mr-1"/> Bitiş
          </label>
          <input 
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>
        
        <div className="w-full lg:w-auto flex justify-end">
          <button 
            onClick={() => {
              setSearchQuery('');
              setSelectedTechnician('all');
              setStartDate('');
              setEndDate('');
            }}
            className="px-4 py-2 text-sm text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
          >
            Filtreleri Temizle
          </button>
        </div>
      </div>

      {/* ── TABLO ── */}
      <div className="bg-white/60 dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-indigo-500" size={40} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Kayıt ID</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Ekipman</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Tarih</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Tip</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Teknisyen</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider">Açıklama</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {filteredRecords.length > 0 ? (
                  filteredRecords.map(record => (
                    <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-mono text-xs text-slate-500">#{record.id}</td>
                      <td className="p-4 font-semibold text-slate-800 dark:text-white">
                        {record.equipmentName}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 font-mono text-xs">
                        {new Date(record.tarih).toLocaleString('tr-TR')}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          record.tip === 'PERIYODIK' 
                            ? 'bg-blue-500/10 text-blue-500' 
                            : record.tip === 'ARIZA' 
                              ? 'bg-rose-500/10 text-rose-500'
                              : 'bg-slate-500/10 text-slate-500'
                        }`}>
                          {record.tip}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-700 dark:text-slate-300">
                        {record.teknisyenName}
                      </td>
                      <td className="p-4 text-slate-500 max-w-xs truncate" title={record.aciklama}>
                        {record.aciklama || '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-500">
                      Gösterilecek kayıt bulunamadı.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default MaintenanceRecordsPage;
