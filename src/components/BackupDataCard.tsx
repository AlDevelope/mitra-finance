import React, { useState } from 'react';
import { DatabaseBackup, FileJson, FileSpreadsheet } from 'lucide-react';
import { downloadBackupJson, downloadBackupExcel } from '../lib/exportData';

// Kartu untuk mengunduh cadangan (backup) seluruh data aplikasi.
// Operasi di sini sepenuhnya read-only: hanya membaca lalu mengunduh file.
export const BackupDataCard: React.FC = () => {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const runExport = async (kind: 'json' | 'excel'): Promise<void> => {
    setBusy(kind);
    setMessage(null);
    try {
      const count = kind === 'json'
        ? await downloadBackupJson()
        : await downloadBackupExcel();
      setMessage('Backup berhasil diunduh (' + count + ' nasabah).');
    } catch (err) {
      console.error('Gagal membuat backup:', err);
      setMessage('Gagal membuat backup. Silakan coba lagi.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="glass p-6 rounded-2xl">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2.5 bg-primary/10 text-primary dark:text-violet-300 rounded-xl">
          <DatabaseBackup className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-stone-900 dark:text-white">Backup &amp; Cadangan Data</h3>
          <p className="text-xs text-stone-500">Unduh salinan data aplikasi</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-stone-50 dark:bg-white/5 rounded-xl border border-stone-200/80 dark:border-white/10">
          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            Unduh seluruh data (nasabah, riwayat cicilan, log angsuran, kosanku, keuangan, dan pengaturan) sebagai cadangan. Proses ini hanya membaca data dan <span className="font-semibold">tidak mengubah apa pun</span> di database.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => runExport('json')}
            disabled={busy !== null}
            className="py-3 bg-primary hover:bg-primary-light text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <FileJson className="w-4 h-4" />
            {busy === 'json' ? 'Menyiapkan...' : 'Backup JSON'}
          </button>
          <button
            onClick={() => runExport('excel')}
            disabled={busy !== null}
            className="py-3 bg-accent hover:bg-primary text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {busy === 'excel' ? 'Menyiapkan...' : 'Export Excel'}
          </button>
        </div>

        {message && (
          <p className="text-xs font-bold text-gray-500 px-1">{message}</p>
        )}

        <p className="text-[10px] text-gray-400 italic px-1">
          Simpan file JSON di tempat aman — berguna untuk memulihkan data bila diperlukan. Disarankan melakukan backup secara rutin.
        </p>
      </div>
    </section>
  );
};

export default BackupDataCard;
