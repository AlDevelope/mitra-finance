import React, { useState, useEffect, useMemo } from 'react';
import { useKeuangan } from '../hooks/useKeuangan';
import { useNasabah } from '../hooks/useNasabah';
import { useSettings } from '../hooks/useSettings';
import { useKosan } from '../hooks/useKosan';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatRupiah } from '../lib/formulas';
import { Settings } from '../types';
import {
  Landmark,
  Wallet,
  Map as MapIcon,
  TrendingUp,
  Hammer,
  DollarSign,
  Edit2,
  Check,
  Plus,
  Trash2,
  Upload
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminConfirmModal } from '../components/AdminConfirmModal';

const KeuanganPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { data: keuangan, loading: loadingKeuangan, error: errorKeuangan } = useKeuangan();
  const { data: nasabahList, loading: loadingNasabah } = useNasabah();
  const { settings, updateSettings } = useSettings();
  const { totals: totalsD1 } = useKosan('D1');
  const { totals: totalsD2 } = useKosan('D2');

  // Sisa modal Den Kost D1 (Uang Renovasi Lama) = Modal D1 - Uang Bersih D1
  const sisaRenovLamaD1 = totalsD1.sisa;
  // Sisa modal Den Kost D2 (Uang Renovasi Baru) = Modal D2 - Uang Bersih D2
  const sisaRenovBaruD2 = totalsD2.sisa;

  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [newLabelText, setNewLabelText] = useState('');

  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');

  const totalSisaHutangNasabah = useMemo(() => {
    if (!nasabahList) return 0;
    return nasabahList.reduce((acc, curr) => acc + (curr.sisa_hutang || 0), 0);
  }, [nasabahList]);

  useEffect(() => {
    if (keuangan) {
      const currentUangRenovBaru = sisaRenovBaruD2;
      const currentUangRenovLama = sisaRenovLamaD1;

      // 1. Uang yang dipinjamkan = Tanah Lama + Tanah Baru + Renov Baru + Renov Lama
      const dipinjamkan = Number(keuangan.uang_tanah_lama || 0) +
                          Number(keuangan.uang_tanah_baru || 0) +
                          currentUangRenovBaru +
                          currentUangRenovLama;

      // 2. Uang Bank Neo = Uang Cash - Uang Dipinjamkan - Uang Stokbit
      const stokbit = Number(keuangan.uang_stokbit || 0);
      const bankNeo = Number(keuangan.uang_cash || 0) - dipinjamkan - stokbit;

      // 3. Total Untung = Uang Nasabah + Uang Cash
      const totalUntung = totalSisaHutangNasabah + Number(keuangan.uang_cash || 0);

      setForm({
        ...keuangan,
        uang_renov: currentUangRenovBaru,
        uang_renov_lama: currentUangRenovLama,
        uang_nasabah: totalSisaHutangNasabah,
        uang_dipinjamkan: dipinjamkan,
        uang_bank_neo: bankNeo,
        total_keuntungan: totalUntung
      });
    }
  }, [keuangan, totalSisaHutangNasabah, sisaRenovBaruD2, sisaRenovLamaD1]);

  const handleResetData = async () => {
    setSaving(true);
    try {
      const resetForm = { ...form };
      Object.keys(resetForm).forEach(key => {
        if (typeof resetForm[key] === 'number' && key !== 'uang_nasabah' && key !== 'uang_renov' && key !== 'uang_renov_lama') {
          resetForm[key] = 0;
        }
      });

      await handleSave(resetForm);
      setForm(resetForm);
      setShowDeleteAllModal(false);
      alert('Data keuangan berhasil direset.');
    } catch (err) {
      alert('Gagal mereset data.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (updatedForm: any) => {
    setSaving(true);
    setSuccess(false);

    try {
      const numRenovBaru = sisaRenovBaruD2;
      const numRenovLama = sisaRenovLamaD1;

      await updateDoc(doc(db, 'keuangan', 'summary'), {
        ...updatedForm,
        uang_renov: numRenovBaru,
        uang_renov_lama: numRenovLama,
        updated_at: serverTimestamp()
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving keuangan:', err);
      alert('Gagal menyimpan data keuangan');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomField = async () => {
    if (!settings || !newCategoryLabel.trim()) return;

    const id = 'custom_' + Date.now();
    const newSettings: Settings = {
      ...settings,
      custom_categories: [...(settings.custom_categories || []), { id, label: newCategoryLabel.trim() }]
    };

    setSaving(true);
    const ok = await updateSettings(newSettings);
    if (ok) {
      const newForm = { ...form, [id]: 0 };
      setForm(newForm);
      await handleSave(newForm);
      setIsAddingCategory(false);
      setNewCategoryLabel('');
    }
    setSaving(false);
  };

  const handleDeleteCategory = async (id: string) => {
    if (!settings || !window.confirm('Hapus kategori ini? Data saldo di dalamnya akan hilang.')) return;

    const newSettings: Settings = {
      ...settings,
      custom_categories: (settings.custom_categories || []).filter(c => c.id !== id)
    };

    const ok = await updateSettings(newSettings);
    if (ok) {
      const newForm = { ...form };
      delete newForm[id];
      setForm(newForm);
      await handleSave(newForm);
    }
  };

  const startEditLabel = (id: string, currentLabel: string) => {
    setEditingField(id);
    setNewLabelText(currentLabel);
  };

  const saveNewLabel = async (id: string) => {
    if (!settings) return;

    let newSettings: Settings;
    const isCoreField = [
      'uang_cash', 'uang_nasabah', 'uang_bank_neo', 'uang_dipinjamkan',
      'total_keuntungan', 'uang_tanah_lama', 'uang_tanah_baru',
      'uang_stokbit', 'uang_renov', 'uang_renov_lama', 'acc_keuntungan'
    ].includes(id);

    if (isCoreField) {
      newSettings = {
        ...settings,
        category_labels: {
          ...settings.category_labels,
          [id]: newLabelText
        }
      };
    } else {
      newSettings = {
        ...settings,
        custom_categories: (settings.custom_categories || []).map(c =>
          c.id === id ? { ...c, label: newLabelText } : c
        )
      };
    }

    const ok = await updateSettings(newSettings);
    if (ok) {
      setEditingField(null);
      handleSave(form);
    }
  };

  const handleChange = (key: string, value: string) => {
    const readonlyKeys = ['uang_nasabah', 'uang_bank_neo', 'uang_dipinjamkan', 'total_keuntungan', 'uang_renov', 'uang_renov_lama'];
    if (readonlyKeys.includes(key)) return;

    const num = parseInt(value.replace(/[^0-9]/g, '')) || 0;
    const newForm = { ...form, [key]: num };

    const renovBaru = sisaRenovBaruD2;
    const renovLama = sisaRenovLamaD1;

    // 1. Uang yang dipinjamkan = Tanah Lama + Tanah Baru + Renov Baru + Renov Lama
    const dipinjamkan = Number(newForm.uang_tanah_lama || 0) +
                        Number(newForm.uang_tanah_baru || 0) +
                        renovBaru +
                        renovLama;

    // 2. Uang Bank Neo = Uang cash - Uang yang dipinjamkan - Uang stokbit
    const stokbit = Number(newForm.uang_stokbit || 0);
    const bankNeo = Number(newForm.uang_cash || 0) - dipinjamkan - stokbit;

    // 3. Total Untung = Uang nasabah + Uang cash
    const totalUntung = Number(newForm.uang_nasabah || 0) + Number(newForm.uang_cash || 0);

    setForm({
      ...newForm,
      uang_renov: renovBaru,
      uang_renov_lama: renovLama,
      uang_dipinjamkan: dipinjamkan,
      uang_bank_neo: bankNeo,
      total_keuntungan: totalUntung
    });
  };

  if (loadingKeuangan || loadingNasabah) return <div className="p-8 text-center text-sm text-stone-500">Memuat data keuangan...</div>;
  if (errorKeuangan) return <div className="p-8 text-center text-sm text-danger font-medium">Error: {errorKeuangan}</div>;
  if (!form) return <div className="p-8 text-center text-sm text-stone-500">Menyiapkan data...</div>;

  const coreFields = [
    { key: 'uang_cash', label: settings?.category_labels?.uang_cash || 'Uang Cash', icon: Wallet, canEdit: true },
    { key: 'uang_nasabah', label: settings?.category_labels?.uang_nasabah || 'Uang Nasabah (Nasabah)', icon: Landmark, readonly: true, canEdit: true },
    { key: 'uang_bank_neo', label: settings?.category_labels?.uang_bank_neo || 'Uang Bank Neo', icon: Landmark, readonly: true, canEdit: true },
    { key: 'uang_dipinjamkan', label: settings?.category_labels?.uang_dipinjamkan || 'Uang Dipinjamkan', icon: DollarSign, readonly: true, canEdit: true },
    { key: 'total_keuntungan', label: settings?.category_labels?.total_keuntungan || 'Total Untung', icon: TrendingUp, readonly: true, canEdit: true, highlight: true },
    { key: 'uang_tanah_lama', label: settings?.category_labels?.uang_tanah_lama || 'Uang Tanah Lama', icon: MapIcon, canEdit: true },
    { key: 'uang_tanah_baru', label: settings?.category_labels?.uang_tanah_baru || 'Uang Tanah Baru', icon: MapIcon, canEdit: true },
    { key: 'uang_stokbit', label: settings?.category_labels?.uang_stokbit || 'Uang Stokbit', icon: Wallet, canEdit: true },
    { key: 'uang_renov', label: settings?.category_labels?.uang_renov || 'Uang Renovasi Baru', icon: Hammer, readonly: true, canEdit: true },
    { key: 'uang_renov_lama', label: settings?.category_labels?.uang_renov_lama || 'Uang Renovasi Lama', icon: Hammer, readonly: true, canEdit: true },
    { key: 'acc_keuntungan', label: settings?.category_labels?.acc_keuntungan || 'ACC Keuntungan', icon: Wallet, canEdit: true },
  ];

  const customFields = (settings?.custom_categories || []).map(c => ({
    key: c.id,
    label: c.label,
    icon: Wallet,
    canEdit: true,
    canDelete: true
  }));

  const filteredCustomFields = customFields.filter(c => c.label.toLowerCase() !== 'acc keuntungan');
  const allFields = [...coreFields, ...filteredCustomFields];

  return (
    <div className="space-y-6">
      <AdminConfirmModal
        isOpen={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirm={handleResetData}
        title="Reset Data Keuangan"
        message="Hati-hati! Tindakan ini akan meriset seluruh nilai pemasukan dan pengeluaran menjadi Rp 0. Data kategori kustom akan tetap ada."
      />

      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-stone-200/80 dark:border-white/10 pb-5">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">
            Pembukuan Keuangan
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Ubah nilai kas manual; kolom bertanda Otomatis dihitung langsung oleh rumus sistem.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowDeleteAllModal(true)}
              className="px-3.5 py-2 rounded-xl font-medium text-xs md:text-sm text-danger bg-white dark:bg-[#1A1D21] border border-red-200 dark:border-red-500/20 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Data
            </button>
          )}
          <Link
            to="/import"
            className="px-3.5 py-2 rounded-xl font-medium text-xs md:text-sm bg-white dark:bg-[#1A1D21] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor
          </Link>
          <button
            type="button"
            onClick={() => setIsAddingCategory(true)}
            className="col-span-2 sm:col-span-1 px-4 py-2 rounded-xl font-semibold text-xs md:text-sm bg-white dark:bg-[#1A1D21] text-primary dark:text-emerald-400 border border-primary/30 hover:bg-primary/5 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Kategori
          </button>
        </div>
      </header>

      {/* Categories Modal */}
      {isAddingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/40">
          <div className="bg-white dark:bg-[#1A1D21] border border-stone-200 dark:border-white/10 rounded-2xl w-full max-w-md p-6 shadow-lg space-y-5">
            <div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white tracking-tight">Kategori Baru</h3>
              <p className="text-xs text-stone-500 mt-1">Masukkan nama kotak keuangan baru Anda.</p>
            </div>
            <input
              autoFocus
              type="text"
              placeholder="Contoh: Tabungan Haji"
              value={newCategoryLabel}
              onChange={e => setNewCategoryLabel(e.target.value)}
              className="w-full bg-stone-50 dark:bg-[#20242A] border border-stone-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-stone-900 dark:text-white font-medium outline-none focus:border-primary transition-colors"
            />
            <div className="flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={() => setIsAddingCategory(false)}
                className="px-4 py-2 bg-stone-100 dark:bg-white/5 text-stone-600 dark:text-stone-300 rounded-xl text-sm font-medium hover:bg-stone-200/70 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || !newCategoryLabel.trim()}
                onClick={handleAddCustomField}
                className="px-5 py-2 bg-primary hover:bg-primary-light text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Tambah'}
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); handleSave(form); }} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allFields.map((field: any) => (
            <div
              key={field.key}
              className={cn(
                "glass p-5 rounded-2xl group relative flex flex-col justify-between gap-3 transition-colors",
                field.highlight && "border-primary/40 bg-emerald-50/30 dark:bg-emerald-500/5",
                !field.readonly && "hover:border-stone-300 dark:hover:border-white/20"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {editingField === field.key ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={newLabelText}
                        onChange={(e) => setNewLabelText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveNewLabel(field.key)}
                        className="flex-1 min-w-0 px-2.5 py-1 bg-white dark:bg-[#20242A] border border-primary/40 rounded-lg text-xs font-medium outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveNewLabel(field.key)}
                        className="px-2 py-1 bg-primary text-white rounded-lg"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs font-medium text-stone-500 dark:text-stone-400 truncate">
                        {field.label}
                      </label>
                      {field.canEdit && (
                        <button
                          type="button"
                          onClick={() => startEditLabel(field.key, field.label)}
                          aria-label={`Ubah label ${field.label}`}
                          className="opacity-0 group-hover:opacity-100 p-0.5 text-stone-400 hover:text-primary transition-opacity"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {field.readonly && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-stone-100 dark:bg-white/10 text-stone-500 dark:text-stone-400">
                      Otomatis
                    </span>
                  )}
                  {field.canDelete && !editingField && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(field.key)}
                      aria-label={`Hapus ${field.label}`}
                      className="p-1 text-stone-400 hover:text-danger rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <field.icon className="w-4 h-4 text-stone-400" />
                </div>
              </div>

              <input
                type="text"
                readOnly={field.readonly}
                value={
                  field.key === 'uang_renov'
                    ? formatRupiah(sisaRenovBaruD2)
                    : field.key === 'uang_renov_lama'
                    ? formatRupiah(sisaRenovLamaD1)
                    : formatRupiah(form?.[field.key] || 0)
                }
                onChange={(e) => handleChange(field.key, e.target.value)}
                className={cn(
                  "w-full bg-transparent text-xl md:text-2xl font-bold tabular-nums outline-none border-b pb-1 transition-colors truncate",
                  field.highlight ? "text-primary dark:text-emerald-400" : "text-stone-900 dark:text-white",
                  field.readonly
                    ? "cursor-default border-transparent"
                    : "border-stone-200 dark:border-white/10 focus:border-primary"
                )}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-2 sticky bottom-16 xl:bottom-4 z-20">
          {success && (
            <p className="text-xs font-semibold text-success bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/20 px-4 py-2.5 rounded-xl">
              Perubahan berhasil disimpan.
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-primary-light text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default KeuanganPage;
