import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Plus, CheckCircle2, Clock, AlertTriangle, Wrench, ChevronRight, X, Loader2, Play, Filter, Edit, Trash2 } from 'lucide-react';
import axiosInstance from '../services/axiosInstance';

const PeriodicChecks = () => {
  const [maintenanceList, setMaintenanceList] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [technicians, setTeknicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterType, setFilterType] = useState('TUMU');
  const [filterId, setFilterId] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    equipmentId: '',
    bakimTuru: '', // Açıklama olarak göndereceğiz
    frequencyTime: 1,
    frequencyType: 'AY',
    sorumluId: '',
    sonBakimTarihi: new Date().toISOString().split('T')[0]
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let periodicEndpoint = '/periodic-checks';
      if (filterType === 'EKIPMAN' && filterId) {
        periodicEndpoint = `/periodic-checks/equipment/${filterId}`;
      } else if (filterType === 'SORUMLU' && filterId) {
        periodicEndpoint = `/periodic-checks/sorumlu/${filterId}`;
      } else if (filterType === 'YAKLASAN') {
        periodicEndpoint = `/periodic-checks/due-soon`;
      }

      const [periodicRes, equipRes, usersRes] = await Promise.all([
        axiosInstance.get(periodicEndpoint).catch(() => ({ data: [] })),
        axiosInstance.get('/equipment').catch(() => ({ data: [] })),
        axiosInstance.get('/users').catch(() => ({ data: [] }))
      ]);

      if (periodicRes.data) setMaintenanceList(periodicRes.data);
      if (equipRes.data) {
        setEquipments(equipRes.data);
        if (equipRes.data.length > 0) setFormData(f => ({ ...f, equipmentId: equipRes.data[0].id }));
      }
      if (usersRes.data) {
        const techs = usersRes.data.filter(u => u.rol === 'TEKNISYEN' || u.rol === 'ADMIN');
        setTeknicians(techs);
        if (techs.length > 0) setFormData(f => ({ ...f, sorumluId: techs[0].id }));
      }
    } catch (err) {
      console.warn("Veriler çekilemedi:", err);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddPlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        equipmentId: Number(formData.equipmentId),
        sorumluId: Number(formData.sorumluId),
        frequencyTime: Number(formData.frequencyTime),
        frequencyType: formData.frequencyType,
        sonBakimTarihi: formData.sonBakimTarihi,
        aciklama: formData.bakimTuru
      };

      if (editingId) {
        await axiosInstance.put(`/periodic-checks/${editingId}`, payload);
        alert('Periyodik bakım planı başarıyla güncellendi.');
      } else {
        await axiosInstance.post('/periodic-checks', payload);
        alert('Yeni periyodik bakım planı başarıyla eklendi.');
      }

      setIsModalOpen(false);
      setEditingId(null);
      setFormData(f => ({ ...f, bakimTuru: '', frequencyTime: 1 }));
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Kayıt sırasında hata oluştu.';
      alert(String(msg));
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setFormData({
      equipmentId: item.equipmentId || '',
      bakimTuru: item.aciklama || '',
      frequencyTime: item.frequencyTime || 1,
      frequencyType: item.frequencyType || 'AY',
      sorumluId: item.sorumluId || '',
      sonBakimTarihi: item.sonBakimTarihi || new Date().toISOString().split('T')[0]
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bu periyodik bakım planını tamamen silmek istediğinize emin misiniz?')) return;
    try {
      await axiosInstance.delete(`/periodic-checks/${id}`);
      fetchData();
    } catch (err) {
      alert('Silme işlemi sırasında hata oluştu.');
    }
  };

  const handleMarkCompleted = async (id) => {
    if (!window.confirm('Bu bakımı bugün yapıldı olarak işaretlemek istiyor musunuz? Bir sonraki bakım tarihi otomatik hesaplanacaktır.')) return;
    try {
      await axiosInstance.post(`/periodic-checks/${id}/mark-completed`);
      fetchData();
    } catch (err) {
      alert('Bakım tamamlanırken hata oluştu.');
    }
  };

  const getStatus = (item) => {
    if (item.bakimZamaniGeldiMi || item.kalanGunSayisi < 0) {
      return { label: 'GECİKTİ / BAKIM ZAMANI', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' };
    }
    if (item.kalanGunSayisi <= 3) {
      return { label: 'YAKLAŞIYOR', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
    }
    return { label: 'PLANLANDI', color: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20' };
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Periyodik Bakım Çizelgesi</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Makine ve ekipmanların düzenli bakımlarını planlayın ve takip edin.</p>
        </div>
        <button 
          onClick={() => {
            setEditingId(null);
            setFormData(f => ({ ...f, bakimTuru: '', frequencyTime: 1, sonBakimTarihi: new Date().toISOString().split('T')[0] }));
            setIsModalOpen(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 shadow-lg shadow-indigo-600/20"
        >
          <Calendar size={18} />
          <span>Yeni Bakım Planla</span>
        </button>
      </div>

      {/* Filtre Çubuğu */}
      <div className="bg-white dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-xl mb-6 mt-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
            <Filter size={18} />
            <span className="text-sm font-semibold">Filtrele:</span>
          </div>
          
          <select 
            value={filterType} 
            onChange={(e) => {
              setFilterType(e.target.value);
              setFilterId('');
            }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 min-w-[160px]"
          >
            <option value="TUMU">Tüm Bakımlar</option>
            <option value="YAKLASAN">Yaklaşan Bakımlar</option>
            <option value="EKIPMAN">Ekipmana Göre</option>
            <option value="SORUMLU">Sorumluya Göre</option>
          </select>

          {filterType === 'EKIPMAN' && (
            <select
              value={filterId}
              onChange={(e) => setFilterId(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 min-w-[200px]"
            >
              <option value="">Ekipman Seçiniz...</option>
              {equipments.map(eq => (
                <option key={eq.id} value={eq.id}>{eq.ad} ({eq.kod || eq.makineNumarasi})</option>
              ))}
            </select>
          )}

          {filterType === 'SORUMLU' && (
            <select
              value={filterId}
              onChange={(e) => setFilterId(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 min-w-[200px]"
            >
              <option value="">Personel Seçiniz...</option>
              {technicians.map(t => (
                <option key={t.id} value={t.id}>{t.adSoyad}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Periyodik Bakım Tablosu */}
      <div className="bg-white dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="animate-spin mr-2" size={20}/> Yükleniyor...
          </div>
        ) : maintenanceList.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Calendar size={40} className="mx-auto mb-3 opacity-30"/>
            <p>Henüz periyodik bakım planı tanımlanmamış.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="p-4">Makine & Bakım Türü</th>
                  <th className="p-4">Tesis</th>
                  <th className="p-4">Periyot</th>
                  <th className="p-4">Son Bakım</th>
                  <th className="p-4">Bir Sonraki Bakım</th>
                  <th className="p-4">Sorumlu Ekip</th>
                  <th className="p-4">Durum</th>
                  <th className="p-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {maintenanceList.map((item) => {
                  const status = getStatus(item);
                  const relatedEq = equipments.find(e => e.id === item.equipmentId);
                  const factoryAd = relatedEq?.factoryEntity?.ad || '—';
                  
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <span className="font-semibold text-slate-800 dark:text-white">{item.equipmentAdi}</span>
                        <span className="block text-xs text-indigo-500 dark:text-indigo-400 font-medium mt-0.5">{item.aciklama || 'Rutin Bakım'}</span>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 text-xs">{factoryAd}</td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 font-mono text-xs">{item.frequencyTime} {item.frequencyType}</td>
                      <td className="p-4 text-slate-500 dark:text-slate-400 text-xs font-mono">
                        {item.sonBakimTarihi ? new Date(item.sonBakimTarihi).toLocaleDateString('tr-TR') : '—'}
                      </td>
                      <td className="p-4 text-slate-700 dark:text-slate-200 text-xs font-mono font-bold">
                        {item.birSonrakiBakimTarihi ? new Date(item.birSonrakiBakimTarihi).toLocaleDateString('tr-TR') : '—'}
                        <span className="block text-slate-400 dark:text-slate-500 font-normal mt-0.5">({item.kalanGunSayisi} gün kaldı)</span>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 text-xs">{item.sorumluAdSoyad || 'Atanmadı'}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleMarkCompleted(item.id)}
                            title="Bakımı Tamamla (Bugün yapıldı olarak işaretle)"
                            className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-400 hover:text-white rounded-lg transition-all flex items-center gap-2 text-xs font-semibold border border-emerald-200 dark:border-emerald-500/30"
                          >
                            <CheckCircle2 size={14} /> Yapıldı
                          </button>
                          
                          <button onClick={() => handleEditClick(item)} className="p-1.5 text-slate-400 hover:text-indigo-500 transition-colors" title="Düzenle">
                            <Edit size={16}/>
                          </button>
                          
                          <button onClick={() => handleDelete(item.id)} className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors" title="Sil">
                            <Trash2 size={16}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Yeni Plan Modalı */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{editingId ? 'Bakım Planını Düzenle' : 'Yeni Periyodik Bakım Planı'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddPlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Makine Seçimi *</label>
                <select 
                  required
                  value={formData.equipmentId}
                  onChange={(e) => setFormData({...formData, equipmentId: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                >
                  {equipments.map(eq => (
                    <option key={eq.id} value={eq.id}>{eq.ad} ({eq.kod})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Bakım Açıklaması *</label>
                <input 
                  type="text" 
                  required 
                  value={formData.bakimTuru}
                  onChange={(e) => setFormData({...formData, bakimTuru: e.target.value})}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                  placeholder="Örn: Yağlama, Filtre Değişimi, Genel Kontrol" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Periyot Miktarı *</label>
                  <input 
                    type="number" min="1"
                    required 
                    value={formData.frequencyTime}
                    onChange={(e) => setFormData({...formData, frequencyTime: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Periyot Türü *</label>
                  <select 
                    required 
                    value={formData.frequencyType}
                    onChange={(e) => setFormData({...formData, frequencyType: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                  >
                    <option value="GUN">Gün</option>
                    <option value="AY">Ay</option>
                    <option value="YIL">Yıl</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Sorumlu Personel *</label>
                  <select 
                    required 
                    value={formData.sorumluId}
                    onChange={(e) => setFormData({...formData, sorumluId: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                  >
                    {technicians.map(t => (
                      <option key={t.id} value={t.id}>{t.adSoyad} ({t.rol})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Son Bakım Tarihi *</label>
                  <input 
                    type="date" 
                    required 
                    value={formData.sonBakimTarihi}
                    onChange={(e) => setFormData({...formData, sonBakimTarihi: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-2 border-t border-slate-200 dark:border-slate-800 mt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 px-4 rounded-xl font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  İptal
                </button>
                <button type="submit" disabled={saving} className="flex-1 py-3 px-4 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {saving ? <Loader2 className="animate-spin" size={18}/> : null}
                  {editingId ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default PeriodicChecks;