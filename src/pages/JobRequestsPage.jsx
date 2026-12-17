import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Wrench, Plus, CheckCircle2, Clock, AlertCircle,
  XCircle, Download, ChevronRight, Loader2,
  Search, Trash2, X, ThumbsUp, ThumbsDown, RotateCcw,
  ArrowRight, ShieldCheck, UploadCloud, FileText, Image as ImageIcon
} from 'lucide-react';
import axiosInstance from '../services/axiosInstance';
import { useAuth } from '../context/AuthContext';

// ─── Arıza Durum Konfigürasyonu ─────────────────────────────────────────────
const BREAKDOWN_STATUS_CONFIG = {
  ACIK:          { label: 'Açık — Bekliyor',   color: 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/20',   icon: '🔴' },
  DEVAM_EDIYOR:  { label: 'Müdahale Ediliyor', color: 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20',       icon: '🔧' },
  COZULDU:       { label: 'Çözüldü',           color: 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20', icon: '✔️' },
  BEKLEMEDE:     { label: 'Beklemede',          color: 'bg-slate-500/10 text-slate-400 border-slate-500/20',                       icon: '⏳' },
  INCELENIYOR:   { label: 'İnceleniyor',        color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',                    icon: '🔍' },
};

// ─── Durum Konfigürasyonu ────────────────────────────────────────────────────
const STATUS_CONFIG = {
  BEKLEMEDE:                  { label: 'Şef Onayı Bekliyor',     color: 'bg-amber-500/10 text-amber-400 border-amber-500/20',   icon: '⏳' },
  SEF_ONAYLADI:               { label: 'Yönetici Onayı Bekliyor', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',      icon: '👤' },
  YONETICI_ONAYLADI:          { label: 'Yönetici Onayladı',       color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', icon: '✅' },
  BAKIMDA:                    { label: 'Bakımda',                  color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: '🔧' },
  ISTEK_SAHIBI_ONAY_BEKLIYOR: { label: 'Kapatma Onayı Bekliyor',  color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',      icon: '🔍' },
  TEKNISYENE_GERI_GONDERILDI: { label: 'Teknisyene Geri Gönderildi', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: '↩️' },
  TAMAMLANDI:                 { label: 'Tamamlandı',              color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: '✔️' },
  REDDEDILDI:                 { label: 'Reddedildi',              color: 'bg-rose-500/10 text-rose-400 border-rose-500/20',      icon: '❌' },
};

const JobRequestsPage = () => {
  const { user: currentUser } = useAuth();
  const location = useLocation();
  const userRole = currentUser?.rol || currentUser?.role || '';
  const userId   = currentUser?.id;

  const [activeTab,       setActiveTab]       = useState('job');
  const [filterStatus,    setFilterStatus]    = useState('all');
  const [loading,         setLoading]         = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);

  // ─── Liste State'leri ────────────────────────────────────────────────────
  const [jobRequests,   setJobRequests]   = useState([]);
  const [breakdownList, setBreakdownList] = useState([]);
  const [stockMaterials, setStockMaterials] = useState([]);

  // ─── Yeni Kayıt Form State ───────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    konu: '', aciklama: '', bolum: 'Üretim', aciliyet: 'NORMAL', makineId: '', kategori: 'MEKANIK', attachmentIds: []
  });
  const [attachmentsPreview, setAttachmentsPreview] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [detailModal, setDetailModal] = useState(null); // { type: 'job' | 'breakdown', data: {...} }

  // ─── Onay/Red Aksiyon Modal State ───────────────────────────────────────
  const [actionModal, setActionModal] = useState(null);
  // { job, type: 'approve' | 'reject' | 'complete' | 'confirm' | 'return' }
  const [actionNote,    setActionNote]    = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // ─── Arıza Kapatma Modalı ────────────────────────────────────────────────
  const [breakdownCloseModal, setBreakdownCloseModal] = useState(null);
  const [breakdownCloseForm, setBreakdownCloseForm] = useState({ aciklama: '', stockItemId: '', kullanilanMiktar: '', iscilikMaliyeti: '' });

  // ─── Tamamlama Modalı (Stok) ─────────────────────────────────────────────
  const [isActionWithStockModalOpen, setIsActionWithStockModalOpen] = useState(false);
  const [actionWithStockType, setActionWithStockType] = useState('complete');
  const [selectedJob,        setSelectedJob]          = useState(null);
  const [completeForm,       setCompleteForm]         = useState({ not: '' });
  const [materialSearch,     setMaterialSearch]       = useState('');
  const [selectedMaterials,  setSelectedMaterials]   = useState([]);

  const [equipments, setEquipments] = useState([]);

  // ─── QR Kod Desteği ──────────────────────────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const eqId = params.get('equipmentId');
    if (eqId) {
      setActiveTab('breakdown');
      setFormData(prev => ({ ...prev, makineId: eqId }));
      setIsModalOpen(true);
    }
  }, [location.search]);

  // ─── Veri Yükleme ────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [wrRes, brRes, stockRes, equipRes] = await Promise.allSettled([
        axiosInstance.get('/work-requests'),
        axiosInstance.get('/breakdown-reports'),
        axiosInstance.get('/stock-items'),
        axiosInstance.get('/equipment')
      ]);

      if (wrRes.status === 'fulfilled' && wrRes.value.data) {
        setJobRequests(wrRes.value.data);
      }
      if (brRes.status === 'fulfilled' && brRes.value.data) {
        setBreakdownList(brRes.value.data.map(item => ({
          id: item.id,
          makine: item.equipment?.ad || 'Bilinmeyen Ekipman',
          ariza: item.aciklama || '—',
          konu: item.konu || '—',
          kategori: item.kategori || '—',
          oncelik: item.oncelik || '—',
          tarih: item.olusturmaTarihi
            ? new Date(item.olusturmaTarihi).toLocaleDateString('tr-TR') : '—',
          bildiren: item.bildiren?.adSoyad || '—',
          sorumlu: item.sorumluBakimci?.adSoyad || '—',
          durum: item.durum || 'DEVAM EDİYOR',
          kapatmaAciklamasi: item.kapatmaAciklamasi || '',
          fotoUrl: item.fotoUrl || '',
          ekler: item.ekler || [],
          isDeclined: item.isDeclined,
          tamamlanmaTarihi: item.tamamlanmaTarihi
        })));
      }
      if (stockRes.status === 'fulfilled' && stockRes.value.data) {
        setStockMaterials(stockRes.value.data);
      }
      if (equipRes.status === 'fulfilled' && equipRes.value.data) {
        setEquipments(equipRes.value.data);
      }
    } catch (err) {
      console.warn('Veri yüklenemedi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ─── Durum Filtresi ──────────────────────────────────────────────────────
  const filteredJobs = jobRequests.filter(item => {
    if (filterStatus === 'active')    return item.durum !== 'TAMAMLANDI' && item.durum !== 'REDDEDILDI';
    if (filterStatus === 'completed') return item.durum === 'TAMAMLANDI';
    return true;
  });

  // ─── ROL BAZLI AKSİYON BUTONU LOJİĞİ ───────────────────────────────────
  // Her iş isteği için mevcut kullanıcının yapabileceği aksiyonları döndürür.
  // Rol kuralları (backend'deki kontrollerle birebir aynı):
  //   SEF       → BEKLEMEDE: ilk onay / red
  //   YONETICI  → SEF_ONAYLADI: ikinci onay / red
  //   TEKNISYEN → YONETICI_ONAYLADI: "Üstüme Al";  BAKIMDA: "Bakımı Tamamla" (+ stoktan düşüm)
  //   OPERATOR  → ISTEK_SAHIBI_ONAY_BEKLIYOR: tamamlanan işi onayla / geri gönder
  //   ADMIN     → sistem kilitlenmesin diye her aşamada işlem yapabilir
  const getActions = (item) => {
    const actions = [];
    const role = String(userRole).replace(/^ROLE_/, '');
    const isAdmin = role === 'ADMIN';
    const sameDept = item.departmentId != null && item.departmentId === currentUser?.departmentId;

    switch (item.durum) {
      case 'BEKLEMEDE':
        if (isAdmin || (role === 'SEF' && (item.sefId === userId || sameDept))) {
          actions.push({ type: 'approve', label: 'İlk Onay', icon: <ThumbsUp size={14}/>, color: 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white border border-emerald-500/30' });
          actions.push({ type: 'reject',  label: 'Reddet', icon: <ThumbsDown size={14}/>, color: 'bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30' });
        }
        break;

      case 'SEF_ONAYLADI':
        if (isAdmin || (role === 'YONETICI' && (item.yoneticiId === userId || sameDept))) {
          actions.push({ type: 'approve', label: 'İkinci Onay', icon: <ShieldCheck size={14}/>, color: 'bg-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white border border-blue-500/30' });
          actions.push({ type: 'reject',  label: 'Reddet', icon: <ThumbsDown size={14}/>, color: 'bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30' });
        }
        break;

      case 'YONETICI_ONAYLADI':
        // Talep açılırken belirli bir teknisyen seçildiyse işi yalnızca o alabilir
        if (isAdmin || (role === 'TEKNISYEN' && (item.bakimGorevlisiId == null || item.bakimGorevlisiId === userId))) {
          actions.push({ type: 'take', label: '🙋 Üstüme Al', icon: null, color: 'bg-amber-500/20 text-amber-500 hover:bg-amber-500 hover:text-white border border-amber-500/30' });
        }
        break;

      case 'BAKIMDA':
      case 'TEKNISYENE_GERI_GONDERILDI':
        // Bakımı tamamla + stoktan düş: yalnızca işi üstüne alan teknisyen
        if (isAdmin || (role === 'TEKNISYEN' && item.bakimGorevlisiId === userId)) {
          actions.push({ type: 'complete', label: 'Bakımı Tamamla', icon: <CheckCircle2 size={14}/>, color: 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white border border-emerald-500/30' });
        }
        break;

      case 'ISTEK_SAHIBI_ONAY_BEKLIYOR':
        // Tamamlanan işi onayla / geri gönder: yalnızca OPERATOR (talebi açan ya da aynı bölümdeki)
        if (isAdmin || (role === 'OPERATOR' && (item.olusturanId === userId || sameDept))) {
          actions.push({ type: 'confirm', label: 'Tamamlanan İşi Onayla', icon: <CheckCircle2 size={14}/>, color: 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white border border-emerald-500/30' });
          actions.push({ type: 'return',  label: 'Geri Gönder',      icon: <RotateCcw size={14}/>,   color: 'bg-orange-500/20 text-orange-400 hover:bg-orange-500 hover:text-white border border-orange-500/30' });
        }
        break;

      default:
        break;
    }
    return actions;
  };

  // ─── Aksiyon Modalını Aç ─────────────────────────────────────────────────
  const openAction = (job, type) => {
    // SADECE "complete" (Teknisyen) ve "confirm" (Kapatma) işlemlerinde malzeme kullanılabilir/kullanılmış olabilir. 
    // Şef/Yönetici onayında (approve) malzeme KULLANILMAZ.
    if (['complete'].includes(type)) {
      setSelectedJob(job);
      setActionWithStockType(type);
      setIsActionWithStockModalOpen(true);
    } else {
      setActionModal({ job, type });
      setActionNote('');
    }
  };

  // ─── Onay / Red / Kapat API Çağrısı ─────────────────────────────────────
  const submitAction = async () => {
    if (!actionModal) return;
    const { job, type } = actionModal;
    setActionLoading(true);
    try {
      const endpointMap = {
        approve: `/work-requests/${job.id}/approve`,
        take:    `/work-requests/${job.id}/take`,
        confirm: `/work-requests/${job.id}/confirm`,
        reject:  `/work-requests/${job.id}/reject`,
        return:  `/work-requests/${job.id}/reject`,  // "return" de reject endpoint'ini kullanır
      };
      await axiosInstance.post(endpointMap[type], { aciklama: actionNote || '—' });
      setActionModal(null);
      setActionNote('');
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'İşlem sırasında hata oluştu.';
      alert(String(msg));
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Tamamlama (Stok ile) ────────────────────────────────────────────────
  const handleAddMaterialToJob = (mat) => {
    if (!selectedMaterials.find(m => m.item.id === mat.id)) {
      setSelectedMaterials([...selectedMaterials, { item: mat, miktar: 1 }]);
    }
    setMaterialSearch('');
  };

  const submitActionWithStock = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await axiosInstance.post(`/work-requests/${selectedJob.id}/${actionWithStockType}-with-stock`, {
        aciklama: completeForm.not || 'İşlem tamamlandı.',
        materialsUsed: selectedMaterials.map(m => ({
          stockItemId: m.item.id,
          kullanilanMiktar: m.miktar
        }))
      });
      setIsActionWithStockModalOpen(false);
      setSelectedJob(null);
      setCompleteForm({ not: '' });
      setSelectedMaterials([]);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Hata oluştu.';
      alert(String(msg));
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Yeni Kayıt Gönder ───────────────────────────────────────────────────
  // ─── Dosya Yükleme İşlemi ────────────────────────────────────────────────
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    setUploadingFile(true);
    try {
      const newAttachmentIds = [...formData.attachmentIds];
      const newPreviews = [...attachmentsPreview];

      for (const file of files) {
        const formDataPayload = new FormData();
        formDataPayload.append('file', file);
        
        const res = await axiosInstance.post('/attachments/upload', formDataPayload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const attachment = res.data;
        newAttachmentIds.push(attachment.id);
        newPreviews.push({
          id: attachment.id,
          name: attachment.dosyaAdi || file.name,
          isImage: file.type.startsWith('image/'),
          url: `http://localhost:8080/api/attachments/download/${attachment.saklananDosyaAdi}`
        });
      }

      setFormData(prev => ({ ...prev, attachmentIds: newAttachmentIds }));
      setAttachmentsPreview(newPreviews);
    } catch (err) {
      alert('Dosya yüklenirken hata oluştu.');
    } finally {
      setUploadingFile(false);
      // Reset input
      e.target.value = null;
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (activeTab === 'job') {
        await axiosInstance.post('/work-requests', {
          konu: formData.konu,
          aciklama: formData.aciklama,
          oncelik: formData.aciliyet,
          equipmentId: Number(formData.makineId),
          departmentId: 1, // TODO: dropdown ile seçilebilir hale getirilebilir
          attachmentIds: formData.attachmentIds,
        });
        alert('İş isteği başarıyla oluşturuldu.');
      } else {
        await axiosInstance.post('/breakdown-reports', {
          equipmentId: Number(formData.makineId),
          aciklama: formData.aciklama,
          konu: formData.konu || 'Arıza Bildirimi',
          kategori: formData.kategori,
          oncelik: formData.aciliyet,
          attachmentIds: formData.attachmentIds,
        });
        alert('Arıza kaydı başarıyla oluşturuldu.');
      }
      setIsModalOpen(false);
      setFormData({ konu: '', aciklama: '', bolum: 'Üretim', aciliyet: 'NORMAL', makineId: '', kategori: 'MEKANIK', attachmentIds: [] });
      setAttachmentsPreview([]);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Kayıt hatası.';
      alert(String(msg));
    }
  };

  // ─── Arıza Üstüne Al ────────────────────────────────────────────────────
  const submitBreakdownStart = async (item) => {
    if (!window.confirm(`#${item.id} numaralı arızayı üstüne alıyorsunuz. Onaylıyor musunuz?`)) return;
    setActionLoading(true);
    try {
      await axiosInstance.post(`/breakdown-reports/${item.id}/start`);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'İşlem sırasında hata oluştu.';
      alert(String(msg));
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Arıza Kapatma ──────────────────────────────────────────────────────
  const submitBreakdownClose = async (e) => {
    e.preventDefault();
    if (!breakdownCloseModal) return;
    setActionLoading(true);
    try {
      const payload = {
        aciklama: breakdownCloseForm.aciklama,
        teknisyenId: userId,
        stockItemId: breakdownCloseForm.stockItemId ? Number(breakdownCloseForm.stockItemId) : null,
        kullanilanMiktar: breakdownCloseForm.kullanilanMiktar ? Number(breakdownCloseForm.kullanilanMiktar) : null,
        iscilikMaliyeti: breakdownCloseForm.iscilikMaliyeti ? Number(breakdownCloseForm.iscilikMaliyeti) : null,
      };
      await axiosInstance.post(`/breakdown-reports/${breakdownCloseModal.item.id}/close`, payload);
      setBreakdownCloseModal(null);
      setBreakdownCloseForm({ aciklama: '', stockItemId: '', kullanilanMiktar: '', iscilikMaliyeti: '' });
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Arıza kapatılırken hata oluştu.';
      alert(String(msg));
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Excel ───────────────────────────────────────────────────────────────
  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      const today = new Date();
      const start = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const end   = today.toISOString().split('T')[0];
      const token = localStorage.getItem('token');
      
      const endpoint = activeTab === 'job' 
        ? `/api/reports/is-istekleri/excel?baslangicTarihi=${start}&bitisTarihi=${end}`
        : `/api/reports/arizalar/excel?baslangicTarihi=${start}&bitisTarihi=${end}`;

      const response = await fetch(
        `http://localhost:8080${endpoint}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!response.ok) throw new Error('Excel servisi 200 OK dönmedi');
      const blob = await response.blob();
      const url  = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; 
      a.download = activeTab === 'job' ? `Is_Istekleri_${end}.xlsx` : `Arizalar_${end}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch (err) {
      console.warn('Excel indirme hatası:', err);
    } finally {
      setDownloadingExcel(false);
    }
  };

  const filteredStock = stockMaterials.filter(m =>
    (m.parcaAdi || '').toLowerCase().includes(materialSearch.toLowerCase())
  );

  // ─── Aksiyon Modal Başlık / Renk ─────────────────────────────────────────
  const actionMeta = {
    approve: { title: 'İş İsteğini Onayla',         color: 'text-emerald-400', btn: 'bg-emerald-600 hover:bg-emerald-500' },
    take:    { title: 'İşi Üstüne Al',               color: 'text-amber-500',   btn: 'bg-amber-600 hover:bg-amber-500' },
    reject:  { title: 'İş İsteğini Reddet',          color: 'text-rose-400',    btn: 'bg-rose-600 hover:bg-rose-500' },
    confirm: { title: 'İşi Kapat & Onayla',           color: 'text-cyan-400',    btn: 'bg-cyan-600 hover:bg-cyan-500' },
    return:  { title: 'Teknisyene Geri Gönder',       color: 'text-orange-400',  btn: 'bg-orange-600 hover:bg-orange-500' },
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Üst Başlık */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">İş İstekleri & Arıza Yönetimi</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Hiyerarşik onay akışı · QR kod entegrasyonu · Malzeme takibi
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all flex items-center space-x-2 shadow-lg shadow-indigo-600/20"
        >
          <Plus size={18} />
          <span>{activeTab === 'job' ? 'Yeni İş İsteği' : 'Yeni Arıza Kaydı'}</span>
        </button>
      </div>

      {/* Sekmeler & Filtre */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 p-3 rounded-2xl gap-4">
        <div className="flex space-x-2 w-full md:w-auto">
          <button onClick={() => setActiveTab('job')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'job' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
            📋 İş İstekleri ({jobRequests.length})
          </button>
          <button onClick={() => setActiveTab('breakdown')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'breakdown' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
            🔧 Arıza Kayıtları ({breakdownList.length})
          </button>
        </div>
        <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none">
            <option value="all">Tüm Kayıtlar</option>
            <option value="active">Aktif Olanlar</option>
            <option value="completed">Tamamlananlar</option>
          </select>
          <button onClick={handleDownloadExcel} disabled={downloadingExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center space-x-2 transition-colors disabled:opacity-50">
            {downloadingExcel ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* İçerik Tablosu — İş İstekleri */}
      {activeTab === 'job' && (
        <div className="bg-white dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl transition-colors">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-500">
              <Loader2 className="animate-spin mr-2" size={20}/> Yükleniyor...
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <Wrench size={40} className="mx-auto mb-3 opacity-30"/>
              <p>Henüz kayıt bulunmuyor.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="p-4">ID / Makine</th>
                    <th className="p-4">Konu & Açıklama</th>
                    <th className="p-4">Oluşturan</th>
                    <th className="p-4">Öncelik</th>
                    <th className="p-4">Durum</th>
                    <th className="p-4 text-right">Aksiyonlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                  {filteredJobs.map(item => {
                    const statusCfg = STATUS_CONFIG[item.durum] || { label: item.durum, color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600', icon: '•' };
                    const actions   = getActions(item);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="p-4">
                          <span className="font-mono text-xs text-indigo-500 dark:text-indigo-400 font-bold">#{item.id}</span>
                          <p className="font-semibold text-slate-800 dark:text-white mt-0.5 max-w-[120px] truncate">{item.equipment?.ad || 'Makine Yok'}</p>
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-slate-800 dark:text-white max-w-[200px] truncate">{item.konu}</p>
                          <p className="text-slate-600 dark:text-slate-400 text-xs max-w-[200px] truncate">{item.aciklama}</p>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300 text-xs">
                          {item.olusturan?.adSoyad || '—'}
                        </td>
                        <td className="p-4">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            item.oncelik === 'ACIL'   ? 'bg-rose-500/20 text-rose-400' :
                            item.oncelik === 'YUKSEK' ? 'bg-orange-500/20 text-orange-400' :
                            'bg-slate-700 text-slate-300'
                          }`}>{item.oncelik || 'NORMAL'}</span>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${statusCfg.color}`}>
                            {statusCfg.icon} {statusCfg.label}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            <button onClick={() => setDetailModal({ type: 'job', data: item })} className="text-indigo-600 hover:text-indigo-500 text-xs font-semibold px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors">Detay</button>
                            {actions.map(act => (
                              <button key={act.type}
                                onClick={() => openAction(item, act.type)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${act.color}`}>
                                {act.icon} {act.label}
                              </button>
                            ))}
                            {actions.length === 0 && item.durum !== 'TAMAMLANDI' && item.durum !== 'REDDEDILDI' && (
                              <span className="text-xs text-slate-500 italic">Bekleniyor...</span>
                            )}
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
      )}

      {/* İçerik Tablosu — Arıza Kayıtları */}
      {activeTab === 'breakdown' && (
        <div className="bg-white dark:bg-slate-900/80 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="p-4">ID / Makine</th>
                  <th className="p-4">Konu / Kategori</th>
                  <th className="p-4">Arıza Açıklaması</th>
                  <th className="p-4">Tarih</th>
                  <th className="p-4">Bildiren / Sorumlu</th>
                  <th className="p-4 text-right">Durum</th>
                  <th className="p-4 text-right">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {breakdownList.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <span className="font-mono text-xs text-rose-500 dark:text-rose-400 font-bold">#{item.id}</span>
                      <p className="font-semibold text-slate-800 dark:text-white mt-0.5 truncate max-w-[120px]">{item.makine}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-slate-800 dark:text-white truncate max-w-[150px]">{item.konu}</p>
                      <span className="text-[10px] text-slate-500 uppercase">{item.kategori} | Öncelik: {item.oncelik}</span>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 max-w-[150px] truncate">{item.ariza}</td>
                    <td className="p-4 text-slate-500 text-xs font-mono">{item.tarih}</td>
                    <td className="p-4">
                      <p className="text-[10px] text-slate-500">Bildiren: <span className="text-slate-700 dark:text-slate-300 font-semibold">{item.bildiren}</span></p>
                      <p className="text-[10px] text-slate-500 mt-1">Sorumlu: <span className="text-slate-700 dark:text-slate-300">{item.sorumlu}</span></p>
                    </td>
                    <td className="p-4 text-right">
                      {(() => {
                        const cfg = BREAKDOWN_STATUS_CONFIG[item.durum] || { label: item.durum, color: 'bg-slate-500/10 text-slate-400 border-slate-500/20', icon: '❓' };
                        return (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${cfg.color}`}>
                            <span>{cfg.icon}</span> {cfg.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="p-4 text-right">
                      {(() => {
                        const isAdminOrTech = userRole === 'ADMIN' || userRole === 'ROLE_ADMIN' || userRole === 'TEKNISYEN' || userRole === 'ROLE_TEKNISYEN';
                        return (
                          <div className="flex gap-2 justify-end flex-wrap">
                            {/* DETAY — herkes görebilir */}
                            <button
                              onClick={() => setDetailModal({ type: 'breakdown', data: item })}
                              className="text-indigo-600 hover:text-indigo-500 text-xs font-semibold px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 dark:text-indigo-400 rounded-lg transition-colors"
                            >Detay</button>

                            {/* ACIK → sadece ADMIN veya TEKNISYEN: "Üstüme Al" */}
                            {item.durum === 'ACIK' && isAdminOrTech && (
                              <button
                                onClick={() => submitBreakdownStart(item)}
                                disabled={actionLoading}
                                className="text-amber-700 hover:text-white text-xs font-semibold px-3 py-1.5 bg-amber-100 hover:bg-amber-500 dark:bg-amber-500/10 dark:hover:bg-amber-500 dark:text-amber-400 dark:hover:text-white rounded-lg transition-colors disabled:opacity-50"
                              >🙋 Üstüme Al</button>
                            )}

                            {/* DEVAM_EDIYOR → sadece ADMIN veya TEKNISYEN: "Çözümü Kaydet" */}
                            {item.durum === 'DEVAM_EDIYOR' && isAdminOrTech && (
                              <button
                                onClick={() => { setBreakdownCloseModal({ item }); setBreakdownCloseForm({ aciklama: '', stockItemId: '', kullanilanMiktar: '', iscilikMaliyeti: '' }); }}
                                className="text-emerald-700 hover:text-white text-xs font-semibold px-3 py-1.5 bg-emerald-100 hover:bg-emerald-600 dark:bg-emerald-500/10 dark:hover:bg-emerald-600 dark:text-emerald-400 dark:hover:text-white rounded-lg transition-colors"
                              >✅ Çözümü Kaydet</button>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Onay/Red Aksiyon Modalı ──────────────────────────────────────────── */}
      {actionModal && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className={`text-lg font-bold ${actionMeta[actionModal.type]?.color}`}>
                  {actionMeta[actionModal.type]?.title}
                </h3>
                <p className="text-slate-500 text-xs mt-1">İş İsteği #{actionModal.job.id} · {actionModal.job.konu}</p>
              </div>
              <button onClick={() => setActionModal(null)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={20}/></button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                {actionModal.type === 'reject' || actionModal.type === 'return' ? 'Ret / Geri Gönderme Nedeni *' : 'Not (Opsiyonel)'}
              </label>
              <textarea
                rows={3}
                value={actionNote}
                onChange={e => setActionNote(e.target.value)}
                required={actionModal.type === 'reject' || actionModal.type === 'return'}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                placeholder={actionModal.type === 'reject' ? 'Reddetme gerekçenizi yazınız...' : 'Onay notunuzu giriniz...'}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setActionModal(null)}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                İptal
              </button>
              <button onClick={submitAction} disabled={actionLoading}
                className={`flex-1 py-2.5 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${actionMeta[actionModal.type]?.btn}`}>
                {actionLoading ? <Loader2 size={16} className="animate-spin"/> : null}
                Onayla & Gönder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tamamlama Modalı (Stok ile) ─────────────────────────────────────── */}
      {isActionWithStockModalOpen && selectedJob && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-500" size={24}/> 
                  {actionWithStockType === 'approve' ? 'İşi Onayla (Bakıma Al)' :
                   actionWithStockType === 'confirm' ? 'İşi Kapat (Son Onay)' :
                   'İşi Tamamla'}
                </h3>
                <p className="text-slate-500 text-xs mt-1">Kayıt #{selectedJob.id} · {selectedJob.konu}</p>
              </div>
              <button onClick={() => { setIsActionWithStockModalOpen(false); setSelectedMaterials([]); }}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={24}/></button>
            </div>

            <form onSubmit={submitActionWithStock} className="space-y-5">
              {/* Malzeme Seçimi */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Kullanılan Malzemeler (Stoktan Düşülür)
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={16}/>
                  <input type="text" value={materialSearch}
                    onChange={e => setMaterialSearch(e.target.value)}
                    placeholder="Stokta malzeme ara..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2 pl-9 pr-4 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"/>
                  {materialSearch && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-40 overflow-y-auto">
                      {filteredStock.length > 0 ? filteredStock.map(mat => (
                        <div key={mat.id} onClick={() => handleAddMaterialToJob(mat)}
                          className="p-3 border-b border-slate-100 dark:border-slate-700/50 hover:bg-indigo-50 dark:hover:bg-indigo-600/20 cursor-pointer flex justify-between text-sm">
                          <span className="text-slate-800 dark:text-slate-200">{mat.parcaAdi}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Mevcut: {mat.miktar} {mat.birim}</span>
                        </div>
                      )) : (
                        <div className="p-3 text-slate-500 text-sm text-center">Malzeme bulunamadı</div>
                      )}
                    </div>
                  )}
                </div>
                {selectedMaterials.length > 0 && (
                  <div className="space-y-2">
                    {selectedMaterials.map(m => (
                      <div key={m.item.id} className="flex justify-between items-center bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                        <span className="text-sm text-slate-700 dark:text-slate-300 truncate pr-4">{m.item.parcaAdi}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <input type="number" min="1" max={m.item.miktar || 999} value={m.miktar}
                            onChange={e => setSelectedMaterials(selectedMaterials.map(s =>
                              s.item.id === m.item.id ? { ...s, miktar: parseInt(e.target.value) || 1 } : s
                            ))}
                            className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-1 text-center text-slate-800 dark:text-white text-sm focus:outline-none"/>
                          <button type="button" onClick={() => setSelectedMaterials(selectedMaterials.filter(s => s.item.id !== m.item.id))}
                            className="text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300">
                            <Trash2 size={16}/>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Not */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">İşlem Notu</label>
                <textarea rows={3} value={completeForm.not}
                  onChange={e => setCompleteForm({ ...completeForm, not: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm resize-none"
                  placeholder="Yapılan işlemler, onay notu veya test sonuçları..."/>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button type="button" onClick={() => { setIsActionWithStockModalOpen(false); setSelectedMaterials([]); }}
                  className="flex-1 py-3 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
                  İptal
                </button>
                <button type="submit" disabled={actionLoading}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                  {actionLoading ? <Loader2 size={16} className="animate-spin"/> : <CheckCircle2 size={16}/>}
                  {actionWithStockType === 'complete' ? 'Kaydet & Stok Düş' : 'Onayla & Stok Düş'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Arıza Kapatma Modalı ────────────────────────────────────────────── */}
      {breakdownCloseModal && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-500" size={24}/> Çözümü Kaydet
                </h3>
                <p className="text-slate-500 text-xs mt-1">Kayıt #{breakdownCloseModal.item.id} · {breakdownCloseModal.item.makine}</p>
              </div>
              <button onClick={() => setBreakdownCloseModal(null)}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={24}/></button>
            </div>
            <form onSubmit={submitBreakdownClose} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Açıklama (Zorunlu)</label>
                <textarea required rows={3} value={breakdownCloseForm.aciklama}
                  onChange={e => setBreakdownCloseForm({ ...breakdownCloseForm, aciklama: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm resize-none"
                  placeholder="Yapılan işlemler, arıza nedeni..."/>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Kullanılan Malzeme</label>
                  <select value={breakdownCloseForm.stockItemId}
                    onChange={e => setBreakdownCloseForm({ ...breakdownCloseForm, stockItemId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm">
                    <option value="">Seçiniz (İsteğe Bağlı)</option>
                    {stockMaterials.map(mat => (
                      <option key={mat.id} value={mat.id}>{mat.parcaAdi} (Mevcut: {mat.miktar})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Miktar</label>
                  <input type="number" min="1" disabled={!breakdownCloseForm.stockItemId} value={breakdownCloseForm.kullanilanMiktar}
                    onChange={e => setBreakdownCloseForm({ ...breakdownCloseForm, kullanilanMiktar: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm disabled:opacity-50"/>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">İşçilik Maliyeti (₺)</label>
                <input type="number" step="0.01" min="0" value={breakdownCloseForm.iscilikMaliyeti}
                  onChange={e => setBreakdownCloseForm({ ...breakdownCloseForm, iscilikMaliyeti: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"/>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setBreakdownCloseModal(null)}
                  className="flex-1 py-3 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
                  İptal
                </button>
                <button type="submit" disabled={actionLoading}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                  {actionLoading ? <Loader2 size={16} className="animate-spin"/> : <CheckCircle2 size={16}/>}
                  Arızayı Kapat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Yeni Kayıt Oluşturma Modalı ─────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {activeTab === 'job' ? 'Yeni İş İsteği Formu' : 'Yeni Arıza Kaydı (QR Destekli)'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={20}/></button>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {activeTab === 'breakdown' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Makine ID (QR'dan Otomatik) *</label>
                      <input type="text" required value={formData.makineId}
                        onChange={e => setFormData({ ...formData, makineId: e.target.value })}
                        className="w-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 rounded-xl px-4 py-3 text-indigo-700 dark:text-indigo-300 font-mono font-bold focus:outline-none text-sm"/>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Kategori *</label>
                      <select value={formData.kategori} onChange={e => setFormData({ ...formData, kategori: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500">
                        <option value="MEKANIK">Mekanik</option>
                        <option value="ELEKTRIK">Elektrik</option>
                        <option value="ELEKTRONIK">Elektronik</option>
                        <option value="YAZILIM">Yazılım</option>
                        <option value="HIDROLIK">Hidrolik</option>
                        <option value="PNOMATIK">Pnömatik</option>
                        <option value="DIGER">Diğer</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Konu / Başlık *</label>
                    <input type="text" required value={formData.konu}
                      onChange={e => setFormData({ ...formData, konu: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                      placeholder="Örn: Makine durdu, ses geliyor..."/>
                  </div>
                </>
              )}
              {activeTab === 'job' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">İlgili Ekipman / Makine *</label>
                    <select required value={formData.makineId}
                      onChange={e => setFormData({ ...formData, makineId: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500">
                      <option value="">Seçiniz...</option>
                      {equipments.map(eq => (
                        <option key={eq.id} value={eq.id}>{eq.ad} ({eq.kod})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Konu / Başlık *</label>
                    <input type="text" required value={formData.konu}
                      onChange={e => setFormData({ ...formData, konu: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm"
                      placeholder="Örn: Hat 3 Pnömatik Valf Değişimi"/>
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Detaylı Açıklama *</label>
                <textarea rows={3} required value={formData.aciklama}
                  onChange={e => setFormData({ ...formData, aciklama: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500 text-sm resize-none"
                  placeholder="Arıza veya talep detaylarını giriniz..."/>
              </div>

              {/* Ekler / Fotoğraf Yükleme */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Ekler (Fotoğraf / PDF)</label>
                <div className="relative">
                  <input type="file" multiple onChange={handleFileUpload} disabled={uploadingFile}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed" />
                  <div className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${uploadingFile ? 'border-indigo-300 bg-indigo-50/50 dark:border-indigo-700 dark:bg-indigo-900/20' : 'border-slate-300 dark:border-slate-700 hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                    {uploadingFile ? (
                      <div className="flex flex-col items-center justify-center text-indigo-500">
                        <Loader2 className="animate-spin mb-2" size={24} />
                        <span className="text-sm font-medium">Yükleniyor...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
                        <UploadCloud size={24} className="mb-2 text-indigo-400" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Dosya seçin veya sürükleyip bırakın</span>
                        <span className="text-xs mt-1">PNG, JPG, PDF (Sınırsız)</span>
                      </div>
                    )}
                  </div>
                </div>
                {attachmentsPreview.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {attachmentsPreview.map(att => (
                      <div key={att.id} className="relative group rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 aspect-video flex items-center justify-center">
                        {att.isImage ? (
                          <img src={att.url} alt="Ek" className="w-full h-full object-cover" />
                        ) : (
                          <FileText size={24} className="text-slate-400" />
                        )}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button type="button" onClick={() => {
                            setFormData(prev => ({ ...prev, attachmentIds: prev.attachmentIds.filter(id => id !== att.id) }));
                            setAttachmentsPreview(prev => prev.filter(p => p.id !== att.id));
                          }} className="text-white hover:text-rose-400">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Öncelik</label>
                <select value={formData.aciliyet}
                  onChange={e => setFormData({ ...formData, aciliyet: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-indigo-500">
                  <option value="DUSUK">Düşük</option>
                  <option value="NORMAL">Normal</option>
                  <option value="YUKSEK">Yüksek</option>
                  <option value="ACIL">Acil</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium py-3 rounded-xl transition-colors text-sm">
                  İptal
                </button>
                <button type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-all text-sm">
                  {activeTab === 'job' ? 'İsteği Gönder (Onaya Sun)' : 'Arıza Kaydı Aç'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Detay Modalı (Job / Breakdown) ─────────────────────────────────── */}
      {detailModal && (
        <div className="fixed inset-0 bg-slate-900/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {detailModal.type === 'job' ? 'İş İsteği Detayı' : 'Arıza Kaydı Detayı'} 
                  <span className="text-indigo-500 ml-2">#{detailModal.data.id}</span>
                </h3>
              </div>
              <button onClick={() => setDetailModal(null)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white"><X size={20}/></button>
            </div>
            
            {detailModal.type === 'job' ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Makine / Ekipman</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.equipment?.ad || '—'}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Konu</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.konu}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Oluşturan</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.olusturan?.adSoyad || '—'}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Durum & Öncelik</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.durum} ({detailModal.data.oncelik})</span>
                  </div>
                </div>
                
                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Açıklama</span>
                  <p className="text-slate-700 dark:text-slate-300">{detailModal.data.aciklama}</p>
                </div>

                {detailModal.data.redNedeni && (
                  <div className="bg-rose-50 dark:bg-rose-500/10 p-3 rounded-xl border border-rose-200 dark:border-rose-500/30">
                    <span className="block text-[10px] text-rose-500 font-bold uppercase tracking-wider mb-1">Reddedilme Nedeni</span>
                    <p className="text-rose-700 dark:text-rose-300 font-medium">{detailModal.data.redNedeni}</p>
                  </div>
                )}

                {detailModal.data.usedMaterials && detailModal.data.usedMaterials.length > 0 && (
                  <div className="bg-indigo-50 dark:bg-indigo-500/10 p-3 rounded-xl border border-indigo-200 dark:border-indigo-500/30">
                    <span className="block text-[10px] text-indigo-500 font-bold uppercase tracking-wider mb-2">Kullanılan Malzemeler (Stoktan Düşüldü)</span>
                    <ul className="space-y-1.5">
                      {detailModal.data.usedMaterials.map(mat => (
                        <li key={mat.stockItemId} className="flex justify-between items-center text-sm">
                          <span className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                            {mat.parcaAdi}
                          </span>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/50 px-2 py-0.5 rounded-md text-xs">
                            {mat.kullanilanMiktar} {mat.birim}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detailModal.data.ekler && detailModal.data.ekler.length > 0 && (
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">Ekli Dosyalar / Fotoğraflar</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {detailModal.data.ekler.map(ek => {
                        const isImage = ek.mimeType && ek.mimeType.startsWith('image/');
                        const downloadUrl = `http://localhost:8080/api/attachments/download/${ek.saklananDosyaAdi}`;
                        return (
                          <a key={ek.id} href={downloadUrl} target="_blank" rel="noopener noreferrer" 
                             className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 aspect-video flex flex-col items-center justify-center hover:border-indigo-500 transition-colors">
                            {isImage ? (
                              <img src={downloadUrl} alt={ek.dosyaAdi} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                            ) : (
                              <FileText size={24} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                            )}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="text-white text-xs font-semibold px-2 text-center break-all">{ek.dosyaAdi}</span>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 dark:bg-slate-900 p-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Görevlendirme & Tarihçeler</span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-950 grid grid-cols-2 gap-y-2 text-xs">
                    <div className="text-slate-500">Şef: <span className="text-slate-800 dark:text-slate-200 font-semibold">{detailModal.data.sef?.adSoyad || 'Atanmadı'}</span></div>
                    <div className="text-slate-500">Şef Onay: <span className="text-slate-800 dark:text-slate-200 font-mono">{detailModal.data.sefOnayTarihi ? new Date(detailModal.data.sefOnayTarihi).toLocaleString('tr-TR') : '—'}</span></div>
                    
                    <div className="text-slate-500">Yönetici: <span className="text-slate-800 dark:text-slate-200 font-semibold">{detailModal.data.yonetici?.adSoyad || 'Atanmadı'}</span></div>
                    <div className="text-slate-500">Yönetici Onay: <span className="text-slate-800 dark:text-slate-200 font-mono">{detailModal.data.yoneticiOnayTarihi ? new Date(detailModal.data.yoneticiOnayTarihi).toLocaleString('tr-TR') : '—'}</span></div>
                    
                    <div className="text-slate-500">Bakım Görevlisi: <span className="text-slate-800 dark:text-slate-200 font-semibold">{detailModal.data.bakimGorevlisi?.adSoyad || 'Atanmadı'}</span></div>
                    <div className="text-slate-500">Teknisyen Tamamlanma: <span className="text-slate-800 dark:text-slate-200 font-mono">{detailModal.data.teknisyenTamamlanmaTarihi ? new Date(detailModal.data.teknisyenTamamlanmaTarihi).toLocaleString('tr-TR') : '—'}</span></div>
                    
                    <div className="text-slate-500">İstek Sahibi Onay: <span className="text-slate-800 dark:text-slate-200 font-mono">{detailModal.data.istekSahibiOnayTarihi ? new Date(detailModal.data.istekSahibiOnayTarihi).toLocaleString('tr-TR') : '—'}</span></div>
                    <div className="text-slate-500 font-bold">Tamamlanma: <span className="text-emerald-600 dark:text-emerald-400 font-mono">{detailModal.data.tamamlanmaTarihi ? new Date(detailModal.data.tamamlanmaTarihi).toLocaleString('tr-TR') : '—'}</span></div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Makine / Ekipman</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.makine}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Konu & Kategori</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.konu} ({detailModal.data.kategori})</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Bildiren</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.bildiren}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Sorumlu Bakımcı</span>
                    <span className="font-semibold text-slate-800 dark:text-white">{detailModal.data.sorumlu}</span>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Arıza Açıklaması</span>
                  <p className="text-slate-700 dark:text-slate-300">{detailModal.data.ariza}</p>
                </div>

                {detailModal.data.kapatmaAciklamasi && (
                  <div className="bg-emerald-50 dark:bg-emerald-500/10 p-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30">
                    <span className="block text-[10px] text-emerald-500 font-bold uppercase tracking-wider mb-1">Kapatma / Çözüm Açıklaması</span>
                    <p className="text-emerald-700 dark:text-emerald-300 font-medium">{detailModal.data.kapatmaAciklamasi}</p>
                  </div>
                )}

                {/* Ek Fotoğraflar / Dosyalar */}
                {detailModal.data.ekler && detailModal.data.ekler.length > 0 && (
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">Ekli Fotoğraflar / Belgeler</span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {detailModal.data.ekler.map(ek => {
                        const isImage = ek.mimeType && ek.mimeType.startsWith('image/');
                        const downloadUrl = `http://localhost:8080/api/attachments/download/${ek.saklananDosyaAdi}`;
                        return (
                          <a key={ek.id} href={downloadUrl} target="_blank" rel="noopener noreferrer"
                             className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 aspect-video flex flex-col items-center justify-center hover:border-indigo-500 transition-colors">
                            {isImage ? (
                              <img src={downloadUrl} alt={ek.dosyaAdi} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                            ) : (
                              <FileText size={24} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                            )}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="text-white text-xs font-semibold px-2 text-center break-all">{ek.dosyaAdi}</span>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Eski fotoUrl alanı (geriye uyumluluk) */}
                {!detailModal.data.ekler?.length && detailModal.data.fotoUrl && (
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Ekli Fotoğraf / Belge</span>
                    <a href={detailModal.data.fotoUrl} target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline">Dosyayı Görüntüle</a>
                  </div>
                )}

                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                  <div>
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Tamamlanma Tarihi</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">{detailModal.data.tamamlanmaTarihi ? new Date(detailModal.data.tamamlanmaTarihi).toLocaleString('tr-TR') : 'Henüz Tamamlanmadı'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">Durum</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{detailModal.data.isDeclined ? 'Reddedildi' : detailModal.data.durum}</span>
                  </div>
                </div>
              </div>
            )}
            <div className="pt-2">
              <button onClick={() => setDetailModal(null)} className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold py-2.5 rounded-xl transition-colors">
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default JobRequestsPage;