import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { QrCode, Plus, Search, Cpu, MapPin, Calendar, CheckCircle2, ChevronRight, X, Edit, Trash2, AlertTriangle } from 'lucide-react';

function EquipmentListPage() {
  const [equipmentList, setEquipmentList] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [formAcik, setFormAcik] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [qrModalEquipment, setQrModalEquipment] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ad: '',
    makineNumarasi: '',
    tip: 'Dikiş Makinası',
    konum: 'A Blok Hat 1',
    kurulumTarihi: '2024-01-15',
    durum: 'AKTIF',
    factoryEntityId: 1,
    departmentId: ''
  });

  const veriGetir = async () => {
    try {
      const res = await api.get('/equipment');
      setEquipmentList(res.data || []);
    } catch (err) {
      console.warn('Ekipmanlar çekilemedi:', err);
      setEquipmentList([]);
    } finally {
      setYukleniyor(false);
    }
  };

  useEffect(() => {

    veriGetir();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleEditClick = (eq) => {
    setEditingId(eq.id);
    setForm({
      ad: eq.ad || '',
      makineNumarasi: eq.makineNumarasi || '',
      tip: eq.tip || '',
      konum: eq.konum || '',
      kurulumTarihi: eq.kurulumTarihi ? String(eq.kurulumTarihi).substring(0, 10) : '',
      durum: eq.durum || 'AKTIF',
      factoryEntityId: eq.factoryEntity?.id || 1,
      departmentId: eq.department?.id || ''
    });
    setFormAcik(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormAcik(false);
    setForm({ ad: '', makineNumarasi: '', tip: 'Dikiş Makinası', konum: 'A Blok Hat 1', kurulumTarihi: '2024-01-15', durum: 'AKTIF', factoryEntityId: 1, departmentId: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setKaydediliyor(true);

    // Backend (Spring Boot) Entity nesneleri (FactoryEntity, Department) için nested obje bekler.
    const payload = {
      ad: form.ad,
      makineNumarasi: form.makineNumarasi,
      tip: form.tip,
      konum: form.konum,
      kurulumTarihi: form.kurulumTarihi,
      durum: form.durum,
      factoryEntity: form.factoryEntityId ? { id: Number(form.factoryEntityId) } : null,
      department: form.departmentId ? { id: Number(form.departmentId) } : null
    };

    try {
      if (editingId) {
        await api.put(`/equipment/${editingId}`, payload);
      } else {
        // Post kısmında backend Map bekliyor, uyumluluk için eski form halini de destekliyor
        await api.post('/equipment', { ...form, ...payload });
      }
      handleCancelEdit();
      veriGetir();
    } catch (err) {
      console.warn('Backend isteği başarısız oldu:', err);
      // Mock fallback if backend is totally unreachable (only for new creations in demo)
      if (!editingId) {
        const newId = Math.floor(Math.random() * 900) + 200;
        setEquipmentList(prev => [{ id: newId, ...form }, ...prev]);
      }
      handleCancelEdit();
    } finally {
      setKaydediliyor(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await api.delete(`/equipment/${deletingId}`);
      setDeletingId(null);
      veriGetir();
    } catch (err) {
      alert("Bu kayıt kullanımda olduğu için silinemez.");
      setDeletingId(null);
    }
  };

  const getStatusBadge = (durum) => {
    switch (durum) {
      case 'AKTIF': return <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-bold">🟢 AKTİF</span>;
      case 'BAKIMDA': return <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-xs font-bold">🟡 BAKIMDA</span>;
      case 'ARIZALI': return <span className="px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full text-xs font-bold">🔴 ARIZALI</span>;
      default: return <span className="px-3 py-1 bg-slate-800 text-slate-400 rounded-full text-xs font-bold">{durum}</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Ekipman & QR Kod Yönetimi</h2>
          <p className="text-slate-500 text-sm mt-1">Fabrikadaki makinelerin listesi, durumları ve otomatik ürettirilen Spring Boot QR kodları.</p>
        </div>
        <button 
          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 shadow-lg shadow-blue-600/20" 
          onClick={() => {
            if (formAcik) {
              handleCancelEdit();
            } else {
              setForm({ ad: '', makineNumarasi: '', tip: '', konum: '', kurulumTarihi: '', durum: 'AKTIF', factoryEntityId: 1, departmentId: '' });
              setFormAcik(true);
            }
          }}
        >
          <Plus size={18} />
          <span>{formAcik ? 'İptal' : 'Yeni Ekipman Ekle'}</span>
        </button>
      </div>

      {formAcik && (
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl backdrop-blur-xl">
          <h3 className="text-lg font-bold text-white mb-2">{editingId ? 'Ekipmanı Düzenle' : 'Yeni Makine Tanım Formu'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              name="ad"
              placeholder="Ekipman Adı (örn: DE1001 Dikiş Makinası)"
              value={form.ad}
              onChange={handleChange}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-blue-500"
              required
            />
            <input
              name="tip"
              placeholder="Tip / Kategori"
              value={form.tip}
              onChange={handleChange}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              name="makineNumarasi"
              placeholder="Makine Numarası (Opsiyonel, otomatik üretilir)"
              value={form.makineNumarasi}
              onChange={handleChange}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              name="konum"
              placeholder="Fabrika İçi Konum / Hat"
              value={form.konum}
              onChange={handleChange}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              name="kurulumTarihi"
              type="date"
              value={form.kurulumTarihi}
              onChange={handleChange}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <button type="button" onClick={handleCancelEdit} className="px-5 py-2.5 text-slate-400 hover:text-white transition-colors">
              İptal
            </button>
            <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl px-5 py-2.5 text-sm transition-all shadow-lg shadow-blue-600/20" disabled={kaydediliyor}>
              {kaydediliyor ? 'Kaydediliyor...' : (editingId ? 'Güncelle' : 'Kaydet ve QR Üret')}
            </button>
          </div>
        </form>
      )}

      {yukleniyor ? (
        <div className="text-slate-500 text-sm py-8">Ekipman listesi yükleniyor...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {equipmentList.map((eq) => (
            <div
              key={eq.id}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur-xl flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl space-y-4"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <span className="font-mono text-xs text-blue-400 font-bold">ID: #{eq.id}</span>
                  <div className="flex gap-2 items-center">
                    {getStatusBadge(eq.durum)}
                  </div>
                </div>
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h3 className="text-lg font-bold text-white leading-snug">{eq.ad}</h3>
                  <div className="flex shrink-0">
                    <button onClick={() => handleEditClick(eq)} className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors">
                      <Edit size={16}/>
                    </button>
                    <button onClick={() => setDeletingId(eq.id)} className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors">
                      <Trash2 size={16}/>
                    </button>
                  </div>
                </div>
                <div className="mb-2">
                  <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-md font-mono border border-slate-700">{eq.makineNumarasi || 'No Yok'}</span>
                </div>
                <div className="space-y-1 text-xs text-slate-400">
                  <p className="flex items-center space-x-2">
                    <Cpu size={14} className="text-slate-500" />
                    <span>Tip: <strong className="text-slate-200">{eq.tip || '—'}</strong></span>
                  </p>
                  <p className="flex items-center space-x-2">
                    <MapPin size={14} className="text-slate-500" />
                    <span className="truncate">Konum: <strong className="text-slate-200">{eq.konum || '—'}</strong></span>
                  </p>
                  <p className="flex items-center space-x-2">
                    <span className="text-slate-500 font-bold ml-5">Tesis/Dep: </span>
                    <span className="truncate text-slate-300">{eq.factoryEntity?.ad || '—'} / {eq.department?.ad || '—'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-4 border-t border-slate-800">
                <button
                  onClick={() => setQrModalEquipment(eq)}
                  className="flex-1 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-colors"
                >
                  <QrCode size={16} className="text-blue-400" />
                  <span>QR Kodu Göster</span>
                </button>
                <button
                  onClick={() => navigate(`/equipment/${eq.id}`)}
                  className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1"
                >
                  <span>Detay</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Spring Boot QR Kod Gösterme Modalı */}
      {qrModalEquipment && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center space-y-5">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white truncate">{qrModalEquipment.ad}</h3>
              <button onClick={() => setQrModalEquipment(null)} className="text-slate-500 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="bg-white p-4 rounded-2xl inline-block shadow-inner">
              <img 
                src={`http://localhost:8080/api/equipment/${qrModalEquipment.id}/qr-code`} 
                alt="Makine QR Kodu"
                className="w-48 h-48 mx-auto"
                onError={(e) => {
                  // Spring Boot kapalıysa tarayıcıda dinamik Google Chart QR göster
                  e.target.onerror = null;
                  e.target.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=http://localhost:5173/breakdown-create?equipmentId=${qrModalEquipment.id}`;
                }}
              />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Bu QR kod okutulduğunda doğrudan makinenin arıza kayıt formunu açar.
            </p>
            <button 
              onClick={() => setQrModalEquipment(null)}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-all"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* Silme Onay Modalı */}
      {deletingId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Ekipmanı Sil</h3>
              <p className="text-slate-400 text-sm mb-6">
                Bu ekipmanı kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
              <div className="flex w-full gap-3">
                <button
                  onClick={() => setDeletingId(null)}
                  className="flex-1 py-3 text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 py-3 text-white bg-rose-600 hover:bg-rose-500 rounded-xl font-semibold transition-colors"
                >
                  Evet, Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquipmentListPage;