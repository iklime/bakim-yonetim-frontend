import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Package, Search, Plus, AlertTriangle, CheckCircle2,
  RefreshCw, X, ChevronDown, Loader2, ChevronLeft, ChevronRight, Download, Edit, Trash2, History
} from 'lucide-react';
import axiosInstance from '../services/axiosInstance';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 20; // Her sayfada kaç kayıt gösterilecek

const StockListPage = () => {
  // ─── Liste State'leri ─────────────────────────────────────────────────────
  const [stockItems, setStockItems] = useState([]);
  const [entities, setEntities]     = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);

  // ─── Sayfalama State'leri ─────────────────────────────────────────────────
  const [currentPage,    setCurrentPage]    = useState(0);      // 0-indexed (Spring)
  const [totalPages,     setTotalPages]     = useState(0);
  const [totalElements,  setTotalElements]  = useState(0);
  const [criticalCount,  setCriticalCount]  = useState(0);

  // ─── Arama State'i ────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');
  const searchTimer = useRef(null); // Debounce için

  // ─── Modal & Toast State'leri ─────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast,       setToast]       = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [originalMiktar, setOriginalMiktar] = useState(null); // düzenlemeye başlarkenki stok

  // Stoktan düşüm (miktarı azaltma) yalnızca TEKNISYEN ve ADMIN'e açık; SEF/YONETICI yalnızca ekleyebilir
  const { user: currentUser } = useAuth();
  const userRole = String(currentUser?.rol || currentUser?.role || '').replace(/^ROLE_/, '');
  const canDecreaseStock = userRole === 'TEKNISYEN' || userRole === 'ADMIN';
  const minMiktar = editingId && !canDecreaseStock && originalMiktar != null ? originalMiktar : 0;
  const [deletingId, setDeletingId] = useState(null);
  const [historyModal, setHistoryModal] = useState(null); // { item: {}, movements: [], loading: false }

  const [formData, setFormData] = useState({
    parcaAdi: '',
    parcaKodu: '',
    miktar: 10,
    kritikSeviye: 3,
    birim: 'Adet',
    birimFiyati: '',
    entityId: '',
    departmentId: ''
  });

  // ─── Veri Yükleme (Sayfalama + Arama) ────────────────────────────────────
  const fetchStock = useCallback(async (page = 0, search = '') => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/stock-items/page', {
        params: { page, size: PAGE_SIZE, search }
      });
      const data = res.data;
      setStockItems(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);

      // Kritik stok sayısını hesapla (sadece mevcut sayfadaki - genel özet için ayrı endpoint eklenebilir)
      const critical = (data.content || []).filter(i => i.miktar <= i.kritikSeviye).length;
      setCriticalCount(critical);
    } catch (err) {
      showToast('Stok verileri yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Tesis listesini sadece bir kez çek
  const fetchEntitiesAndDeps = useCallback(async () => {
    try {
      const [resE, resD] = await Promise.all([
        axiosInstance.get('/entities'),
        axiosInstance.get('/departments')
      ]);
      setEntities(resE.data || []);
      setDepartments(resD.data || []);
      if (resE.data?.length > 0) {
        setFormData(f => ({ ...f, entityId: resE.data[0].id }));
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    fetchEntitiesAndDeps();
    fetchStock(0, '');
  }, [fetchEntitiesAndDeps, fetchStock]);

  // Arama terimi değiştiğinde 400ms debounce ile ilk sayfaya dön
  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setCurrentPage(0);
      fetchStock(0, searchTerm);
    }, 400);
    return () => clearTimeout(searchTimer.current);
  }, [searchTerm, fetchStock]);

  // Sayfa değiştiğinde veri çek
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    fetchStock(newPage, searchTerm);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ─── Yeni Malzeme Kaydet ─────────────────────────────────────────────────
  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (!formData.entityId) {
      showToast('Lütfen bir tesis seçiniz.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await axiosInstance.put(`/stock-items/${editingId}`, {
          parcaAdi:      formData.parcaAdi,
          parcaKodu:     formData.parcaKodu,
          miktar:        Number(formData.miktar),
          kritikSeviye:  Number(formData.kritikSeviye),
          birim:         formData.birim,
          birimFiyati:   formData.birimFiyati ? Number(formData.birimFiyati) : null,
          factoryEntity: { id: Number(formData.entityId) },
          department:    formData.departmentId ? { id: Number(formData.departmentId) } : null
        });
        showToast('Malzeme başarıyla güncellendi.');
      } else {
        await axiosInstance.post('/stock-items', {
          parcaAdi:      formData.parcaAdi,
          parcaKodu:     formData.parcaKodu,
          miktar:        Number(formData.miktar),
          kritikSeviye:  Number(formData.kritikSeviye),
          birim:         formData.birim,
          birimFiyati:   formData.birimFiyati ? Number(formData.birimFiyati) : null,
          factoryEntity: { id: Number(formData.entityId) },
          department:    formData.departmentId ? { id: Number(formData.departmentId) } : null
        });
        showToast('Malzeme başarıyla stoğa eklendi.');
      }
      setIsModalOpen(false);
      setEditingId(null);
      setFormData(f => ({ ...f, parcaAdi: '', parcaKodu: '', miktar: 10, kritikSeviye: 3, birimFiyati: '', departmentId: '' }));
      fetchStock(currentPage, searchTerm); // Mevcut sayfayı yenile
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Kayıt sırasında hata oluştu.';
      showToast(String(msg), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setOriginalMiktar(item.miktar || 0);
    setFormData({
      parcaAdi: item.parcaAdi || '',
      parcaKodu: item.parcaKodu || '',
      miktar: item.miktar || 0,
      kritikSeviye: item.kritikSeviye || 0,
      birim: item.birim || 'Adet',
      birimFiyati: item.birimFiyati || '',
      entityId: item.factoryEntity?.id || (entities.length > 0 ? entities[0].id : ''),
      departmentId: item.department?.id || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await axiosInstance.delete(`/stock-items/${deletingId}`);
      showToast('Stok başarıyla silindi.');
      setDeletingId(null);
      fetchStock(currentPage, searchTerm);
    } catch (err) {
      showToast('Bu kayıt kullanımda olduğu için silinemez.', 'error');
      setDeletingId(null);
    }
  };

  // window.open JWT göndermediği için backend boş 403 dönüyordu.
  // Dosyayı token ile (axiosInstance) blob olarak indirip tarayıcıya kaydettiriyoruz.
  const handleDownloadExcel = async () => {
    try {
      const res = await axiosInstance.get('/reports/stok/excel', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Stok_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Excel indirilemedi. Oturumunuzu kontrol edin.', 'error');
    }
  };

  const handleHistoryClick = async (item) => {
    setHistoryModal({ item, movements: [], loading: true });
    try {
      const res = await axiosInstance.get(`/stock-movements/stock-item/${item.id}`);
      setHistoryModal({ item, movements: res.data || [], loading: false });
    } catch (err) {
      showToast('Hareket geçmişi alınamadı.', 'error');
      setHistoryModal(null);
    }
  };

  // ─── Stok Durumu ──────────────────────────────────────────────────────────
  const getStockStatus = (miktar, kritik) => {
    if (miktar > kritik)   return { label: 'YETERLİ',     color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', dot: 'bg-emerald-500' };
    if (miktar === kritik) return { label: 'SINIRDA',     color: 'bg-amber-500/10 text-amber-400 border-amber-500/20',   dot: 'bg-amber-500' };
    return                        { label: 'KRİTİK STOK', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20',     dot: 'bg-rose-500 animate-ping' };
  };

  // ─── Sayfa numarası üreten yardımcı ──────────────────────────────────────
  const getPageNumbers = () => {
    const pages = [];
    const start = Math.max(0, currentPage - 2);
    const end   = Math.min(totalPages - 1, currentPage + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Kritik Stok & Envanter Takibi</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 flex items-center gap-2 flex-wrap">
            Toplam <span className="text-slate-900 dark:text-white font-semibold">{totalElements.toLocaleString('tr-TR')}</span> kayıt
            {criticalCount > 0 && (
              <span className="px-2 py-0.5 bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-full text-xs font-bold">
                ⚠️ {criticalCount} kritik kalem!
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fetchStock(currentPage, searchTerm)}
            disabled={loading}
            className="p-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
            title="Yenile"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleDownloadExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 shadow-lg shadow-emerald-600/20"
            title="Excel'e Aktar"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Excel</span>
          </button>
          <button
            onClick={() => {
              setEditingId(null);
              setFormData(f => ({ ...f, parcaAdi: '', parcaKodu: '', miktar: 10, kritikSeviye: 3, birimFiyati: '', departmentId: '' }));
              setIsModalOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 shadow-lg shadow-indigo-600/20"
          >
            <Plus size={18} />
            <span>Yeni Malzeme Tanımla</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl backdrop-blur-xl">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Parça adı veya kodu ile arayın..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="animate-spin mr-2" size={20} /> Yükleniyor...
          </div>
        ) : stockItems.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Package size={40} className="mx-auto mb-3 opacity-30" />
            <p>{searchTerm ? 'Aranan kriterlere uygun malzeme bulunamadı.' : 'Henüz stok kalemi tanımlanmamış.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 w-10">Durum</th>
                  <th className="p-4">Parça Kodu</th>
                  <th className="p-4">Malzeme Adı</th>
                  <th className="p-4">Tesis & Departman</th>
                  <th className="p-4">Mevcut / Kritik</th>
                  <th className="p-4">Birim Fiyat</th>
                  <th className="p-4 text-center">Stok Durumu</th>
                  <th className="p-4 text-right">Aksiyon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm text-slate-700 dark:text-slate-300">
                {stockItems.map((item) => {
                  const status = getStockStatus(item.miktar, item.kritikSeviye);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <span className={`block w-3 h-3 rounded-full mx-auto ${status.dot}`} />
                      </td>
                      <td className="p-4">
                        <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-bold">{item.parcaKodu}</span>
                      </td>
                      <td className="p-4 font-semibold text-slate-900 dark:text-white max-w-xs">{item.parcaAdi}</td>
                      <td className="p-4 text-xs">
                        <div className="font-semibold">{item.factoryEntity?.ad || '—'}</div>
                        <div className="text-slate-500 mt-0.5">{item.department?.ad || '—'}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">{item.miktar} {item.birim}</span>
                          <span className="text-xs text-slate-500">(Kritik: {item.kritikSeviye})</span>
                        </div>
                      </td>
                      <td className="p-4 text-xs">
                        {item.birimFiyati ? `₺${item.birimFiyati.toFixed(2)}` : '—'}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-2 shrink-0">
                          <button onClick={() => handleHistoryClick(item)} className="p-1.5 text-slate-400 hover:text-cyan-500 transition-colors" title="Hareket Geçmişi">
                            <History size={16}/>
                          </button>
                          <button onClick={() => handleEditClick(item)} className="p-1.5 text-slate-400 hover:text-indigo-500 transition-colors" title="Düzenle">
                            <Edit size={16}/>
                          </button>
                          <button onClick={() => setDeletingId(item.id)} className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors" title="Sil">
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

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30">
            <p className="text-xs text-slate-500">
              Sayfa <span className="text-slate-900 dark:text-slate-300 font-semibold">{currentPage + 1}</span> / {totalPages}
              &nbsp;·&nbsp;
              Toplam <span className="text-slate-900 dark:text-slate-300 font-semibold">{totalElements.toLocaleString('tr-TR')}</span> kayıt
            </p>

            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(0)}
                disabled={currentPage === 0}
                className="px-2 py-1.5 text-xs rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
              >
                «
              </button>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 0}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft size={14} /> Önceki
              </button>
              {getPageNumbers().map(p => (
                <button
                  key={p}
                  onClick={() => handlePageChange(p)}
                  className={`w-8 h-8 text-xs rounded-lg font-semibold transition-colors ${
                    p === currentPage
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages - 1}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
              >
                Sonraki <ChevronRight size={14} />
              </button>
              <button
                onClick={() => handlePageChange(totalPages - 1)}
                disabled={currentPage >= totalPages - 1}
                className="px-2 py-1.5 text-xs rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-xl rounded-3xl p-6 shadow-2xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="text-indigo-500" size={24} /> 
                {editingId ? 'Stok Kalemini Düzenle' : 'Yeni Stok Kalemi'}
              </h3>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingId(null);
                }} className="text-slate-500 hover:text-slate-900 dark:hover:text-white">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMaterial} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Parça Adı *</label>
                <input
                  type="text" required
                  value={formData.parcaAdi}
                  onChange={(e) => setFormData(f => ({ ...f, parcaAdi: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Parça / Stok Kodu *</label>
                <input
                  type="text" required
                  value={formData.parcaKodu}
                  onChange={(e) => setFormData(f => ({ ...f, parcaKodu: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Mevcut Stok *</label>
                  <input type="number" min={minMiktar} required
                    value={formData.miktar}
                    onChange={(e) => setFormData(f => ({ ...f, miktar: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                  {minMiktar > 0 && (
                    <p className="text-[11px] text-slate-500 mt-1">Stok azaltma yalnızca teknisyen tarafından yapılabilir.</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Kritik Eşik *</label>
                  <input type="number" min="0" required
                    value={formData.kritikSeviye}
                    onChange={(e) => setFormData(f => ({ ...f, kritikSeviye: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Birim</label>
                  <div className="relative">
                    <select
                      value={formData.birim}
                      onChange={(e) => setFormData(f => ({ ...f, birim: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm appearance-none focus:outline-none focus:border-indigo-500"
                    >
                      <option>Adet</option>
                      <option>KG</option>
                      <option>Litre</option>
                      <option>Metre</option>
                      <option>Kutu</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Birim Fiyat (₺)</label>
                  <input type="number" min="0" step="0.01"
                    value={formData.birimFiyati}
                    onChange={(e) => setFormData(f => ({ ...f, birimFiyati: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Tesis *</label>
                  <div className="relative">
                    <select required
                      value={formData.entityId}
                      onChange={(e) => setFormData(f => ({ ...f, entityId: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm appearance-none focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">— Tesis Seçiniz —</option>
                      {entities.map(e => (
                        <option key={e.id} value={e.id}>{e.ad}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Departman (Opsiyonel)</label>
                  <div className="relative">
                    <select
                      value={formData.departmentId}
                      onChange={(e) => setFormData(f => ({ ...f, departmentId: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white text-sm appearance-none focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">— Tümü —</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.id}>{d.ad}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingId(null);
                  }}
                  className="px-5 py-2.5 text-slate-500 dark:text-slate-400 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? 'Kaydediliyor...' : (editingId ? 'Güncelle' : 'Kaydet')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2 animate-in slide-in-from-bottom-5 z-50
          ${toast.type === 'error' ? 'bg-rose-500/90 text-white' : 'bg-emerald-500/90 text-white'}`}>
          {toast.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span className="font-semibold text-sm">{toast.msg}</span>
        </div>
      )}

      {historyModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-3xl rounded-3xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4 shrink-0">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Hareket Geçmişi</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{historyModal.item.parcaAdi} <span className="font-mono text-indigo-500">({historyModal.item.parcaKodu})</span></p>
              </div>
              <button onClick={() => setHistoryModal(null)} className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto mt-4 pr-2">
              {historyModal.loading ? (
                <div className="flex items-center justify-center py-12 text-indigo-500">
                  <Loader2 className="animate-spin" size={32} />
                </div>
              ) : historyModal.movements.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <History size={40} className="mx-auto mb-3 opacity-30" />
                  <p>Bu malzemeye ait hiçbir hareket bulunamadı.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {historyModal.movements.map((mov, i) => (
                    <div key={mov.id || i} className="flex gap-4 p-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/50">
                      <div className="shrink-0 flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${mov.hareketTipi === 'GIRIS' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'}`}>
                          {mov.hareketTipi === 'GIRIS' ? '+' : '-'}
                        </div>
                        {i !== historyModal.movements.length -1 && <div className="w-0.5 h-full bg-slate-200 dark:bg-slate-800 mt-2"></div>}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className={`font-bold text-sm ${mov.hareketTipi === 'GIRIS' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {mov.hareketTipi === 'GIRIS' ? 'STOK GİRİŞİ' : 'STOK ÇIKIŞI'} 
                            </span>
                            <span className="text-slate-900 dark:text-white font-mono ml-2 font-semibold">({mov.miktar} {historyModal.item.birim})</span>
                          </div>
                          <span className="text-xs text-slate-500 font-mono">
                            {mov.olusturmaTarihi ? new Date(mov.olusturmaTarihi).toLocaleString('tr-TR') : '—'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{mov.aciklama}</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                          <span className="bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded">İşlem Yapan: <span className="font-semibold text-slate-700 dark:text-slate-200">{mov.yapanKullaniciAdSoyad || 'Bilinmiyor'}</span></span>
                          <span className="bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded">Kaynak: {mov.kaynakTipi} (ID: {mov.kaynakId})</span>
                          <span className="bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded font-mono">Önceki: {mov.oncekiMiktar} → Sonraki: {mov.sonrakiMiktar}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default StockListPage;