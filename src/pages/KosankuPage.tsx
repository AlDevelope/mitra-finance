import React, { useState, useEffect, useMemo } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp, 
  deleteDoc, 
  doc, 
  getDocs, 
  writeBatch 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { KosanRecord } from '../types';
import { formatRupiah, parseExcelValue } from '../lib/formulas';
import { Plus, Trash2, TrendingUp, Wallet, Home, Download, Edit2, Check, X as XIcon } from 'lucide-react';
import { motion } from 'motion/react';
import * as XLSX from 'xlsx';
import { useSettings } from '../hooks/useSettings';
import { useAuth } from '../context/AuthContext';
import { logNotification } from '../lib/notifications';
import { NotificationType } from '../types';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
import { cn } from '../lib/utils';

import { useKosan } from '../hooks/useKosan';

const KosankuPage: React.FC = () => {
  const { settings, updateSettings } = useSettings();
  const { isAdmin } = useAuth();
  const [kost, setKost] = useState<'D1' | 'D2'>('D1');
  const { records, totals, loading } = useKosan(kost);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ bulan: '', masuk: 0, keluar: 0, keterangan: '' });
  const [localMasuk, setLocalMasuk] = useState('0');
  const [localKeluar, setLocalKeluar] = useState('0');
  const [isEditingModal, setIsEditingModal] = useState(false);
  const [newModalVal, setNewModalVal] = useState(settings?.kosan_modal?.toString() || '15000000');
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);

  const handleUpdateModal = async () => {
    if (!settings) return;
    const modalPatch = kost === 'D2'
      ? { kosan_modal_baru: Number(newModalVal) }
      : { kosan_modal: Number(newModalVal) };
    const ok = await updateSettings({ ...settings, ...modalPatch });
    if (ok) {
      await logNotification(
        'Modal Kosan Diperbarui',
        `Modal renovasi Den Kost ${kost} diperbarui menjadi ${formatRupiah(Number(newModalVal))}.`,
        NotificationType.INFO
      );
      setIsEditingModal(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'kosanku'), {
        ...form,
        masuk: Number(form.masuk),
        keluar: Number(form.keluar),
        kost,
        created_at: serverTimestamp()
      });
      
      await logNotification(
        'Pemasukan Kosan Terdaftar',
        `Berhasil mencatat data Den Kost ${kost} bulan ${form.bulan}: Masuk ${formatRupiah(form.masuk)}, Keluar ${formatRupiah(form.keluar)}.`,
        NotificationType.SUCCESS
      );

      setShowAdd(false);
      setForm({ bulan: '', masuk: 0, keluar: 0, keterangan: '' });
      setLocalMasuk('0');
      setLocalKeluar('0');
    } catch (err) {
      alert('Gagal menambah data');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Hapus record ini?')) {
      const recordToDelete = records.find(r => r.id === id);
      await deleteDoc(doc(db, 'kosanku', id));
      
      if (recordToDelete) {
        await logNotification(
          'Data Kosan Dihapus',
          `Menghapus catatan kosan bulan ${recordToDelete.bulan}.`,
          NotificationType.ERROR
        );
      }
    }
  };

  const handleDeleteAll = async () => {
    try {
      const batch = writeBatch(db);
      records.forEach((r) => {
        batch.delete(doc(db, 'kosanku', r.id));
      });
      await batch.commit();
      
      await logNotification(
        'Database Kosanku Dibersihkan',
        `Seluruh data pemasukan/pengeluaran Den Kost ${kost} telah dihapus.`,
        NotificationType.ERROR
      );
      
      setShowDeleteAllModal(false);
      alert(`Seluruh data Den Kost ${kost} telah dihapus.`);
    } catch (err: any) {
      alert(`Gagal menghapus data: ${err.message}`);
    }
  };

  const [isImporting, setImporting] = useState(false);

  const handleExport = () => {
    const exportData = records.map(r => ({
      'Bulan': r.bulan,
      'Masuk': r.masuk,
      'Keluar': r.keluar,
      'Keterangan': r.keterangan || '-',
      'Saldo': r.jumlah
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    ws['!cols'] = [
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 30 },
      { wch: 20 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Kosanku');
    XLSX.writeFile(wb, `Data_Kosanku_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const importExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames.find(n => n.toLowerCase().includes('kosan')) || 
                       wb.SheetNames.find(n => n.toLowerCase().includes('pemasukan')) || 
                       wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        const data = XLSX.utils.sheet_to_json(ws, { range: 1 });

        let count = 0;
        for (const row of data as any[]) {
          const bulan = row.Bulan || row.bulan || row.Month || '';
          
          if (!bulan || String(bulan).toLowerCase().includes('jumlah') || String(bulan).toLowerCase().includes('modal') || String(bulan).toLowerCase().includes('sisa')) {
            continue;
          }

          const masuk = parseExcelValue(row.Masuk || row.masuk || row['Uang Masuk'] || 0);
          const keluar = parseExcelValue(row.Keluar || row.keluar || row['Uang Keluar'] || 0);
          const keterangan = row.Keterangan || row.keterangan || row.Ket || 'Import';

          await addDoc(collection(db, 'kosanku'), {
            bulan: String(bulan),
            masuk,
            keluar,
            keterangan: String(keterangan),
            kost,
            created_at: serverTimestamp()
          });
          count++;
        }
        alert(`Berhasil impor ${count} data kosanku`);
      } catch (err: any) {
        console.error('Import Error:', err);
        alert('Gagal mengimpor file kosan: ' + err.message);
      } finally {
        setImporting(false);
        if (e.target) e.target.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  if (loading) return <div className="p-8 text-center text-gray-400 font-bold">Memuat data kosan...</div>;

  return (
    <div className="space-y-8 pb-20">
      <AdminConfirmModal 
        isOpen={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirm={handleDeleteAll}
        title={`Hapus Seluruh Data Den Kost ${kost}`}
        message={`Hati-hati! Tindakan ini akan menghapus SELURUH catatan pemasukan dan pengeluaran Den Kost ${kost} dari server secara permanen.`}
      />
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight text-primary">Den Kost {kost}</h2>
          <p className="text-gray-500 font-medium italic">Keterangan Uang Kosan · {kost === 'D2' ? 'Renovasi Baru' : 'Renovasi Lama'}</p>
        </div>
        <div className="grid grid-cols-2 md:flex md:gap-3 gap-2 w-full md:w-auto">
          {isAdmin && (
            <button 
              onClick={() => setShowDeleteAllModal(true)}
              className="px-3 md:px-6 py-2 md:py-3 bg-red-50 text-red-500 border border-red-100 rounded-xl md:rounded-xl font-bold text-[10px] md:text-sm hover:bg-red-100 transition-all flex items-center justify-center gap-1.5 md:gap-2"
            >
              <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" /> Hapus Semua
            </button>
          )}
          <button 
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-6 py-2 md:py-3 bg-white border border-gray-100 text-gray-600 rounded-xl md:rounded-xl font-bold text-[10px] md:text-sm hover:bg-gray-50 transition-all"
          >
            <Download className="w-4 h-4 md:w-5 md:h-5" /> Export Excel
          </button>
          <label className="flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-6 py-2 md:py-3 bg-white border border-gray-100 text-gray-600 rounded-xl md:rounded-xl font-bold text-[10px] md:text-sm cursor-pointer hover:bg-gray-50 transition-all">
            <Download className="w-4 h-4 md:w-5 md:h-5" /> Import XLSX
            <input type="file" hidden onChange={importExcel} accept=".xlsx, .xls" />
          </label>
          <button 
            onClick={() => setShowAdd(!showAdd)}
            className="col-span-2 md:col-span-1 flex items-center justify-center gap-1.5 md:gap-2 px-4 md:px-8 py-2 md:py-3 bg-accent text-white rounded-xl md:rounded-xl font-black text-[10px] md:text-sm shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 md:w-5 md:h-5" /> Tambah Data
          </button>
        </div>
      </header>

      <div className="flex gap-1.5 p-1 bg-stone-100 dark:bg-white/5 rounded-xl w-full md:w-fit">
        {(['D1', 'D2'] as const).map((k) => (
          <button
            key={k}
            onClick={() => { setKost(k); setShowAdd(false); setIsEditingModal(false); }}
            className={cn(
              'flex-1 md:flex-none md:px-8 py-2 rounded-lg text-sm font-semibold transition-colors',
              kost === k
                ? 'bg-white dark:bg-[#1A1D21] text-primary dark:text-emerald-400 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            )}
          >
            Den Kost {k}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="glass p-4 md:p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Pemasukan</p>
            <TrendingUp className="w-4 h-4 text-success" />
          </div>
          <h3 className="text-base md:text-2xl font-bold tabular-nums text-stone-900 dark:text-white leading-tight">{formatRupiah(totals.terkumpul)}</h3>
        </div>

        <div className="glass p-4 md:p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Uang Bersih</p>
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <h3 className="text-base md:text-2xl font-bold tabular-nums text-stone-900 dark:text-white leading-tight">{formatRupiah(totals.uangBersih)}</h3>
        </div>

        <div className="glass p-4 md:p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Modal Renov</p>
            {isAdmin ? (
              <button
                onClick={() => { setIsEditingModal(true); setNewModalVal(totals.modalRenov.toString()); }}
                className="p-1 text-stone-400 hover:text-primary rounded-md transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Home className="w-4 h-4 text-stone-400" />
            )}
          </div>
          {isEditingModal ? (
            <div className="flex gap-1.5 mt-1">
              <input
                type="text"
                value={formatRupiah(Number(newModalVal) || 0)}
                onChange={e => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  setNewModalVal(raw);
                }}
                className="bg-stone-50 dark:bg-[#20242A] border border-primary/40 outline-none text-stone-900 dark:text-white font-semibold px-2 py-1 rounded-lg w-full text-xs md:text-sm tabular-nums"
                autoFocus
              />
              <button onClick={handleUpdateModal} className="px-2 py-1 bg-primary text-white rounded-lg"><Check className="w-3.5 h-3.5" /></button>
            </div>
          ) : (
            <h3 className="text-base md:text-2xl font-bold tabular-nums text-stone-900 dark:text-white leading-tight">{formatRupiah(totals.modalRenov)}</h3>
          )}
        </div>

        <div className="p-4 md:p-5 rounded-2xl bg-primary text-white">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">Sisa Modal</p>
            <TrendingUp className="w-4 h-4 text-emerald-200 rotate-180" />
          </div>
          <h3 className="text-base md:text-2xl font-bold tabular-nums leading-tight">{formatRupiah(totals.sisa)}</h3>
        </div>
      </div>

      {showAdd && (
        <motion.section initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="glass p-8 rounded-2xl border-2 border-primary/10">
          <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Bulan</label>
              <input type="text" required value={form.bulan} onChange={e => setForm({...form, bulan: e.target.value})} className="w-full px-4 py-3.5 bg-gray-50 rounded-2xl outline-none font-medium" placeholder="Contoh: Januari" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Keluar</label>
              <input 
                type="text" 
                required 
                value={localKeluar} 
                onChange={e => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  const num = parseInt(raw) || 0;
                  setLocalKeluar(formatRupiah(num));
                  setForm({...form, keluar: num});
                }} 
                className="w-full px-4 py-3.5 bg-gray-50 rounded-2xl outline-none font-medium" 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Masuk</label>
              <input 
                type="text" 
                required 
                value={localMasuk} 
                onChange={e => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  const num = parseInt(raw) || 0;
                  setLocalMasuk(formatRupiah(num));
                  setForm({...form, masuk: num});
                }} 
                className="w-full px-4 py-3.5 bg-gray-50 rounded-2xl outline-none font-medium" 
              />
            </div>
            <button type="submit" className="bg-primary text-white py-4 rounded-2xl font-bold shadow-xs">Simpan Data</button>
          </form>
        </motion.section>
      )}

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[320px] md:min-w-[600px]">
            <thead>
              <tr className="text-[8px] md:text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest bg-gray-50/50 dark:bg-slate-800/50 border-b dark:border-white/5">
                <th className="px-3 md:px-6 py-3 md:py-5 font-black">Bulan</th>
                <th className="px-3 md:px-6 py-3 md:py-5 font-black">Keluar</th>
                <th className="px-3 md:px-6 py-3 md:py-5 font-black">Masuk</th>
                <th className="px-3 md:px-6 py-3 md:py-5 font-black">Jumlah</th>
                <th className="px-3 md:px-6 py-3 md:py-5 text-right font-black">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5 font-bold">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                  <td className="px-3 md:px-6 py-3 md:py-5 text-slate-800 dark:text-slate-200 text-[10px] md:text-sm">{r.bulan}</td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-danger text-[10px] md:text-sm">{formatRupiah(r.keluar)}</td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-success text-[10px] md:text-sm">{formatRupiah(r.masuk)}</td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-primary dark:text-emerald-400 text-xs md:text-base font-black">{formatRupiah(r.jumlah)}</td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-right">
                    <button onClick={() => handleDelete(r.id)} className="p-1 md:p-2 text-gray-300 hover:text-danger hover:bg-danger/5 rounded-lg md:rounded-xl transition-all">
                      <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-medium italic">Belum ada data kosan tercatat</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default KosankuPage;
