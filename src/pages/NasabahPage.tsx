import React, { useState } from 'react';
import { useNasabah } from '../hooks/useNasabah';
import { formatRupiah } from '../lib/formulas';
import { Search, Plus, Grid, List as ListIcon, MessageCircle, Eye, Download, FileSpreadsheet, Trash2, ArrowUpDown } from 'lucide-react';
import { NasabahStatus, NotificationType } from '../types';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import * as XLSX from 'xlsx';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminConfirmModal } from '../components/AdminConfirmModal';
import { logNotification } from '../lib/notifications';

const NasabahPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { data: nasabahList, loading } = useNasabah();
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('SEMUA');
  const [sortBy, setSortBy] = useState<string>('nama_asc');
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const filteredList = nasabahList.filter(n => {
    const matchesSearch = n.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          n.barang.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'SEMUA' || n.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const sortedList = [...filteredList].sort((a, b) => {
    switch (sortBy) {
      case 'nama_desc': return b.nama.localeCompare(a.nama);
      case 'sisa_desc': return (b.sisa_hutang || 0) - (a.sisa_hutang || 0);
      case 'sisa_asc': return (a.sisa_hutang || 0) - (b.sisa_hutang || 0);
      case 'progress_desc': return (b.progress_persen || 0) - (a.progress_persen || 0);
      case 'mgu_asc': return (a.sisa_angsuran || 0) - (b.sisa_angsuran || 0);
      case 'nama_asc':
      default: return a.nama.localeCompare(b.nama);
    }
  });

  const handleExport = () => {
    const exportData = sortedList.map(n => ({
      'Nama': n.nama,
      'Barang': n.barang,
      'Uang Muka': n.uang_muka,
      'Jumlah Angsuran': n.jumlah_angsuran,
      'Rp per Angsuran': n.rp_per_angsuran,
      'Angsuran Terbayar': n.angsuran_terbayar,
      'Sisa Angsuran': n.sisa_angsuran,
      'Sisa Hutang': n.sisa_hutang,
      'WhatsApp': n.whatsapp_number,
      'Status': n.status,
      'Catatan': n.catatan
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);

    ws['!cols'] = [
      { wch: 25 },
      { wch: 20 },
      { wch: 15 },
      { wch: 15 },
      { wch: 18 },
      { wch: 18 },
      { wch: 15 },
      { wch: 20 },
      { wch: 20 },
      { wch: 15 },
      { wch: 30 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nasabah');
    XLSX.writeFile(wb, 'Data_Nasabah_' + new Date().toISOString().split('T')[0] + '.xlsx');
  };

  const handleDeleteAll = async () => {
    setIsDeletingAll(true);
    try {
      const batch = writeBatch(db);
      const snap = await getDocs(collection(db, 'nasabah'));
      snap.docs.forEach(d => {
        batch.delete(d.ref);
      });
      await batch.commit();

      await logNotification(
        'Database Nasabah Dibersihkan',
        'Seluruh data nasabah telah dihapus dari sistem.',
        NotificationType.ERROR
      );

      setShowDeleteAllModal(false);
      alert('Seluruh data nasabah berhasil dihapus.');
    } catch (err: any) {
      alert('Gagal menghapus data: ' + err.message);
    } finally {
      setIsDeletingAll(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-sm text-stone-500">Memuat data nasabah...</div>;

  return (
    <div className="space-y-6">
      <AdminConfirmModal
        isOpen={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirm={handleDeleteAll}
        title="Hapus Seluruh Nasabah"
        message="Hati-hati! Tindakan ini akan menghapus SELURUH data nasabah secara permanen. Pastikan Anda sudah membackup data ke Excel jika diperlukan."
      />
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200/80 dark:border-white/10 pb-5">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">
            Daftar Nasabah
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            {sortedList.length} nasabah ditampilkan
          </p>
        </div>
        {isAdmin && (
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setShowDeleteAllModal(true)}
              disabled={isDeletingAll}
              className="px-3.5 py-2 rounded-xl font-medium text-xs md:text-sm text-danger bg-white dark:bg-[#1A1D21] border border-red-200 dark:border-red-500/20 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Semua
            </button>
            <Link
              to="/import"
              className="px-3.5 py-2 rounded-xl font-medium text-xs md:text-sm bg-white dark:bg-[#1A1D21] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Import
            </Link>
            <button
              onClick={handleExport}
              className="px-3.5 py-2 rounded-xl font-medium text-xs md:text-sm bg-white dark:bg-[#1A1D21] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <Link
              to="/nasabah/tambah"
              className="px-4 py-2 rounded-xl font-semibold text-xs md:text-sm bg-primary hover:bg-primary-light text-white transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </Link>
          </div>
        )}
      </header>

      {/* Toolbar */}
      <div className="glass p-3 rounded-2xl flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Cari nama nasabah atau barang..."
            className="w-full pl-10 pr-3.5 py-2 bg-stone-50 dark:bg-[#20242A] border border-stone-200/80 dark:border-white/10 rounded-xl focus:border-primary focus:bg-white dark:focus:bg-[#20242A] transition-colors outline-none text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="relative w-full md:w-auto">
          <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-3.5 h-3.5 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full md:w-auto pl-8 pr-7 py-2 bg-stone-50 dark:bg-[#20242A] border border-stone-200/80 dark:border-white/10 rounded-xl focus:border-primary transition-colors outline-none text-xs md:text-sm font-medium text-stone-700 dark:text-stone-200 appearance-none cursor-pointer"
          >
            <option value="nama_asc">Nama (A-Z)</option>
            <option value="nama_desc">Nama (Z-A)</option>
            <option value="sisa_desc">Sisa Cicilan Terbesar</option>
            <option value="sisa_asc">Sisa Cicilan Terkecil</option>
            <option value="progress_desc">Progress Tertinggi</option>
            <option value="mgu_asc">Paling Dekat Lunas</option>
          </select>
        </div>

        <div className="flex w-full md:w-auto gap-2">
          <div className="flex flex-1 md:flex-none bg-stone-100/80 dark:bg-white/5 p-1 rounded-xl overflow-x-auto hide-scrollbar">
            {['SEMUA', 'AKTIF', 'LUNAS', 'MENUNGGAK'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap",
                  filterStatus === s
                    ? "bg-white dark:bg-[#20242A] text-stone-900 dark:text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-white"
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 bg-stone-100/80 dark:bg-white/5 p-1 rounded-xl">
            <button
              onClick={() => setView('grid')}
              aria-label="Tampilan kartu"
              className={cn(
                "p-1.5 rounded-lg transition-colors",
                view === 'grid'
                  ? "bg-white dark:bg-[#20242A] text-stone-900 dark:text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-stone-500 dark:text-stone-400"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('list')}
              aria-label="Tampilan daftar"
              className={cn(
                "p-1.5 rounded-lg transition-colors",
                view === 'list'
                  ? "bg-white dark:bg-[#20242A] text-stone-900 dark:text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-stone-500 dark:text-stone-400"
              )}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedList.map((nasabah) => (
            <div
              key={nasabah.id}
              className="glass p-5 rounded-2xl hover:border-stone-300 dark:hover:border-white/20 transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-stone-100 dark:bg-white/10 flex items-center justify-center font-semibold text-stone-700 dark:text-stone-200 text-sm shrink-0">
                      {nasabah.nama.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base text-stone-900 dark:text-white truncate">
                        {nasabah.nama}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                        {nasabah.barang}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide uppercase shrink-0",
                      nasabah.status === NasabahStatus.LUNAS
                        ? "bg-emerald-50 text-success dark:bg-emerald-500/15"
                        : nasabah.status === NasabahStatus.MENUNGGAK
                        ? "bg-red-50 text-danger dark:bg-red-500/15"
                        : "bg-stone-100 text-stone-700 dark:bg-white/10 dark:text-stone-300"
                    )}
                  >
                    {nasabah.status}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-stone-500 dark:text-stone-400">Progress</span>
                    <span className="font-semibold text-stone-800 dark:text-stone-200 tabular-nums">
                      {nasabah.progress_persen}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-stone-100 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${nasabah.progress_persen}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 py-3 border-y border-stone-100 dark:border-white/5">
                  <div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">Sisa Angsuran</p>
                    <p className="font-semibold text-sm text-stone-900 dark:text-white tabular-nums mt-0.5">
                      {nasabah.sisa_angsuran} <span className="text-xs font-normal text-stone-400">MGU</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">Sisa Cicilan</p>
                    <p className="font-semibold text-sm text-danger tabular-nums mt-0.5">
                      {formatRupiah(nasabah.sisa_hutang)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  to={'/nasabah/' + nasabah.id}
                  className="flex-1 bg-primary hover:bg-primary-light text-white py-2 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" /> Detail
                </Link>
                <a
                  href={'https://wa.me/' + nasabah.whatsapp_number}
                  aria-label={`Hubungi ${nasabah.nama} via WhatsApp`}
                  className="w-10 h-9 bg-stone-100 dark:bg-white/5 text-success hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-stone-200/80 dark:border-white/10 rounded-xl flex items-center justify-center transition-colors shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[760px]">
              <thead>
                <tr className="bg-stone-50 dark:bg-white/5 border-b border-stone-200/80 dark:border-white/10">
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Nama / Barang</th>
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider text-center">Status</th>
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider text-right">Angsuran</th>
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider text-right">Sisa Cicilan</th>
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Progress</th>
                  <th className="px-5 py-3.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {sortedList.map((nasabah) => (
                  <tr key={nasabah.id} className="hover:bg-stone-50/70 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-white/10 flex items-center justify-center font-semibold text-stone-700 dark:text-stone-200 text-xs shrink-0">
                          {nasabah.nama.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-stone-900 dark:text-white truncate max-w-[180px] lg:max-w-none">{nasabah.nama}</p>
                          <p className="text-xs text-stone-500 truncate max-w-[180px] lg:max-w-none">{nasabah.barang}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-semibold inline-block uppercase",
                          nasabah.status === NasabahStatus.LUNAS
                            ? "bg-emerald-50 text-success dark:bg-emerald-500/15"
                            : nasabah.status === NasabahStatus.MENUNGGAK
                            ? "bg-red-50 text-danger dark:bg-red-500/15"
                            : "bg-stone-100 text-stone-700 dark:bg-white/10 dark:text-stone-300"
                        )}
                      >
                        {nasabah.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      <p className="text-sm font-semibold text-stone-900 dark:text-white">{nasabah.angsuran_terbayar}/{nasabah.jumlah_angsuran}</p>
                      <p className="text-[11px] text-stone-400">Sisa {nasabah.sisa_angsuran}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm font-semibold text-danger tabular-nums">
                      {formatRupiah(nasabah.sisa_hutang)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="w-24">
                        <div className="flex justify-between text-[11px] font-medium mb-1 tabular-nums">
                          <span className="text-stone-700 dark:text-stone-300">{nasabah.progress_persen}%</span>
                        </div>
                        <div className="h-1.5 bg-stone-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: nasabah.progress_persen + '%' }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          to={'/nasabah/' + nasabah.id}
                          className="p-2 bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-stone-200 rounded-lg hover:bg-primary hover:text-white transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <a
                          href={'https://wa.me/' + nasabah.whatsapp_number}
                          className="p-2 bg-stone-100 dark:bg-white/5 text-success rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/15 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default NasabahPage;
