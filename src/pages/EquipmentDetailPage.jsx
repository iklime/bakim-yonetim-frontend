import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { ArrowLeft, Cpu, MapPin, Calendar, QrCode, Wrench, AlertTriangle, ShieldCheck, Download } from 'lucide-react';

function EquipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState(null);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [breakdowns, setBreakdowns] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    const veriGetir = async () => {
      try {
        const [eqRes, maintRes, breakRes] = await Promise.allSettled([
          api.get(`/equipment/${id}`),
          api.get('/maintenance-records'),
          api.get('/breakdown-reports'),
        ]);

        if (eqRes.status === 'fulfilled' && eqRes.value.data) {
          setEquipment(eqRes.value.data);
        } else {
          setEquipment(null);
        }

        if (maintRes.status === 'fulfilled' && maintRes.value.data) {
          setMaintenanceRecords(maintRes.value.data.filter(m => m.equipment?.id === Number(id)));
        } else {
          setMaintenanceRecords([]);
        }

        if (breakRes.status === 'fulfilled' && breakRes.value.data) {
          setBreakdowns(breakRes.value.data.filter(b => b.equipment?.id === Number(id)));
        } else {
          setBreakdowns([]);
        }


      } catch (err) {
        console.warn('Detay çekilirken hata:', err);
      } finally {
        setYukleniyor(false);
      }
    };
    veriGetir();
  }, [id]);

  const getStatusBadge = (durum) => {
    switch (durum) {
      case 'AKTIF': return <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-bold">🟢 AKTİF</span>;
      case 'BAKIMDA': return <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-xs font-bold">🟡 BAKIMDA</span>;
      case 'ARIZALI': return <span className="px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full text-xs font-bold">🔴 ARIZALI</span>;
      default: return <span className="px-3 py-1 bg-slate-800 text-slate-400 rounded-full text-xs font-bold">{durum}</span>;
    }
  };

  if (yukleniyor) {
    return <div className="text-slate-500 text-sm p-8">Ekipman detayları yükleniyor...</div>;
  }

  if (!equipment) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500 p-8">
        <button onClick={() => navigate('/equipment')} className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-medium mb-4">
          <ArrowLeft size={18} /><span>Tüm Ekipmanlara Dön</span>
        </button>
        <div className="text-rose-400 text-sm font-bold bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
          Ekipman bulunamadı veya yüklenirken bir hata oluştu.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Üst Geri Butonu */}
      <button 
        onClick={() => navigate('/equipment')} 
        className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
      >
        <ArrowLeft size={18} />
        <span>Tüm Ekipmanlara Dön</span>
      </button>

      {/* Makine Ana Kartı ve QR Kod Yan Yana */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sol Alan: Makine Detay Bilgileri */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl space-y-6">
          <div className="flex justify-between items-start border-b border-slate-800 pb-4">
            <div>
              <span className="font-mono text-xs text-blue-400 font-bold">EKİPMAN ID: #{equipment.id}</span>
              <h2 className="text-2xl font-bold text-white mt-1">{equipment.ad}</h2>
              {equipment.makineNumarasi && (
                <span className="inline-block mt-2 text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-md font-mono border border-slate-700">{equipment.makineNumarasi}</span>
              )}
            </div>
            {getStatusBadge(equipment.durum)}
          </div>

          {equipment.isPeriodicTimeCame && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start space-x-3">
              <AlertTriangle className="text-amber-500 shrink-0" size={20} />
              <div>
                <h4 className="text-sm font-bold text-amber-400">Periyodik Bakım Zamanı Geldi!</h4>
                <p className="text-xs text-amber-500/80 mt-1">Bu makinenin periyodik bakım tarihi gelmiştir veya geçmiştir. (Kalan Gün: <span className="font-mono font-bold">{equipment.periodDayLeft}</span>)</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Makine Tipi</span>
              <span className="text-sm font-bold text-slate-200">{equipment.tip || '—'}</span>
            </div>
            <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Tesis & Departman</span>
              <span className="text-sm font-bold text-slate-200 truncate block" title={`${equipment.factoryEntity?.ad || '—'} / ${equipment.department?.ad || '—'}`}>
                {equipment.factoryEntity?.ad || '—'} / {equipment.department?.ad || '—'}
              </span>
            </div>
            <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Fabrika Konumu</span>
              <span className="text-sm font-bold text-slate-200">{equipment.konum || '—'}</span>
            </div>
            <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Kurulum Tarihi</span>
              <span className="text-sm font-mono text-slate-300">{equipment.kurulumTarihi || '—'}</span>
            </div>
            <div className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Son Bakım Zamanı</span>
              <span className="text-sm font-mono text-slate-300">{equipment.sonBakimTarihi || '—'}</span>
            </div>
          </div>


        </div>

        {/* Sağ Alan: Spring Boot QR Kod Kartı */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl flex flex-col justify-center items-center text-center space-y-4">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <QrCode size={16} className="text-blue-400" />
            <span>Otomatik Üretilen QR Kod</span>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-inner border border-slate-700">
            <img 
              src={`http://localhost:8080/api/equipment/${equipment.id}/qr-code`} 
              alt="Makine QR Kodu"
              className="w-44 h-44 mx-auto"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=http://localhost:5173/breakdown-create?equipmentId=${equipment.id}`;
              }}
            />
          </div>

          <p className="text-xs text-slate-400">
            Bu QR kodu yazdırıp makine üzerine yapıştırabilirsiniz. Mobil kamera ile okutulduğunda doğrudan bu makinenin arıza bildirimi açılır.
          </p>
        </div>

      </div>

      {/* Alt Sekmeler: Arıza Kayıtları ve Bakım Geçmişi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Arıza Kayıtları */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <AlertTriangle size={18} className="text-rose-400" />
            <span>Arıza Kayıtları ({breakdowns.length})</span>
          </h3>

          {breakdowns.length === 0 ? (
            <p className="text-slate-500 text-xs py-4">Bu ekipmana ait henüz arıza kaydı yok.</p>
          ) : (
            <div className="space-y-3">
              {breakdowns.map(b => (
                <div key={b.id} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-white text-sm">{b.konu}</span>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm truncate">{b.aciklama}</p>
                    <span className="block text-[10px] text-slate-500 mt-1 font-mono">Öncelik: {b.oncelik || 'YÜKSEK'} | Bildiren: {b.bildiren?.adSoyad || '—'}</span>
                  </div>
                  <span className="px-2.5 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-md text-xs font-bold">
                    {b.durum}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Periyodik Bakım Geçmişi */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Wrench size={18} className="text-emerald-400" />
            <span>Bakım Geçmişi ({maintenanceRecords.length})</span>
          </h3>

          {maintenanceRecords.length === 0 ? (
            <p className="text-slate-500 text-xs py-4">Bu ekipmana ait tamamlanan bakım kaydı yok.</p>
          ) : (
            <div className="space-y-3">
              {maintenanceRecords.map(m => (
                <div key={m.id} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-white text-sm">{m.tip}</span>
                    <span className="text-xs font-mono text-slate-400">{m.tarih ? new Date(m.tarih).toLocaleDateString('tr-TR') : '—'}</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-2">{m.aciklama}</p>
                  <p className="text-[10px] text-slate-500 font-bold">Teknisyen: <span className="text-slate-300 font-normal">{m.teknisyen?.adSoyad || 'Bilinmiyor'}</span></p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

export default EquipmentDetailPage;