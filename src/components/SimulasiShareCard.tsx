import React, { useRef, useState, useEffect } from 'react';
import { toPng } from 'html-to-image';
import { formatRupiah } from '../lib/formulas';
import { Building2, Download, MessageCircle, Moon, Sun, X as XIcon, Calculator } from 'lucide-react';
import { useSettings } from '../hooks/useSettings';

interface SimulasiShareCardProps {
  harga: number;
  uangMuka: number;
  pendanaan: number;
  weeklyTenors: any[];
  monthlyTenors: any[];
  calculateCicilan: (p: number, i: number, t: number) => number;
  calculateTotal: (p: number, i: number) => number;
  onClose: () => void;
}

export const SimulasiShareCard: React.FC<SimulasiShareCardProps> = ({
  harga,
  uangMuka,
  pendanaan,
  weeklyTenors,
  monthlyTenors,
  calculateCicilan,
  calculateTotal,
  onClose
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const { settings } = useSettings();

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    setIsDarkMode(
      document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  }, []);

  const generatePng = async (): Promise<string> => {
    if (!cardRef.current) throw new Error('Elemen kartu belum siap.');
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: isDarkMode ? '#14131D' : '#FFFFFF',
    });
  };

  const shareToWA = async () => {
    if (cardRef.current === null || isProcessing) return;
    setIsProcessing(true);

    try {
      const dataUrl = await generatePng();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `Simulasi-MitraFinance99.png`, { type: 'image/png' });

      let text = `*SIMULASI ANGSURAN MITRA FINANCE 99*\n\n`;
      text += `Harga Barang: ${formatRupiah(harga)}\n`;
      text += `Uang Muka (DP): ${formatRupiah(uangMuka)}\n`;
      text += `Total Pendanaan: ${formatRupiah(pendanaan)}\n\n`;

      text += `*MINGGUAN*\n`;
      weeklyTenors.forEach(t => {
        text += `- ${t.label}: ${formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}/mgu\n`;
      });

      text += `\n*BULANAN*\n`;
      monthlyTenors.forEach(t => {
        text += `- ${t.label}: ${formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}/bln\n`;
      });

      text += `\nTerima kasih! Silakan hubungi kami untuk proses selanjutnya.`;

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Simulasi Angsuran',
          text
        });
      } else {
        const waLink = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(waLink, '_blank');

        const link = document.createElement('a');
        link.download = `Simulasi-MitraFinance99.png`;
        link.href = dataUrl;
        link.click();
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Failed to share/generate image', err);
      alert('Gagal memproses gambar untuk dibagikan.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = async () => {
    if (cardRef.current === null || isDownloading) return;
    setIsDownloading(true);
    try {
      const dataUrl = await generatePng();
      const link = document.createElement('a');
      link.download = `Simulasi-MitraFinance99.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate image', err);
      alert('Gagal menyimpan gambar.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-stone-950/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#1B1A24] border border-stone-200 dark:border-white/10 rounded-2xl w-full max-w-[460px] overflow-hidden shadow-xl flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 border-b border-stone-200/80 dark:border-white/10 flex justify-between items-center bg-[#F8F7FA] dark:bg-[#16151E] shrink-0">
          <div>
            <h3 className="font-bold text-base text-stone-900 dark:text-white tracking-tight">
              Bagikan Simulasi
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
              Preview gambar yang akan dibagikan
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label="Ubah tema kartu"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1A24] text-stone-600 dark:text-stone-300 hover:text-primary transition-colors"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
              className="w-9 h-9 flex items-center justify-center hover:bg-stone-200/70 dark:hover:bg-white/10 rounded-lg transition-colors text-stone-500 hover:text-stone-900 dark:hover:text-white"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 custom-scrollbar bg-[#EFECF5] dark:bg-[#0D0C12]">
          <div
            ref={cardRef}
            className={`w-full max-w-[420px] mx-auto rounded-2xl overflow-hidden border ${
              isDarkMode
                ? 'bg-[#14131D] text-[#F4F3F8] border-white/10'
                : 'bg-white text-[#1D1B24] border-[#E6E2F0]'
            }`}
          >
            <div className="h-1 w-full bg-[#8D72E1]" />

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                {settings?.logo_url ? (
                  <img src={settings.logo_url} alt="Logo" crossOrigin="anonymous" className="w-9 h-9 object-contain rounded-lg" />
                ) : (
                  <div className="w-9 h-9 bg-[#7E60D6] rounded-lg flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-white" />
                  </div>
                )}
                <div>
                  <h1 className={`text-sm font-bold leading-tight ${isDarkMode ? 'text-white' : 'text-[#1D1B24]'}`}>
                    Mitra Finance 99
                  </h1>
                  <p className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'}`}>
                    Simulasi Pembiayaan Digital
                  </p>
                </div>
              </div>

              <div
                className={`rounded-xl p-4 border space-y-3.5 ${
                  isDarkMode ? 'bg-[#1C1B28] border-white/8' : 'bg-[#FAF9FC] border-[#EAE6F3]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#8D72E1]" />
                  <h2 className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'}`}>
                    Ringkasan Harga
                  </h2>
                </div>

                <div>
                  <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>
                    Harga Barang
                  </p>
                  <p className={`text-2xl font-bold tabular-nums mt-0.5 ${isDarkMode ? 'text-white' : 'text-[#1D1B24]'}`}>
                    {formatRupiah(harga)}
                  </p>
                </div>

                <div className={`grid grid-cols-2 gap-3 pt-3 border-t ${isDarkMode ? 'border-white/8' : 'border-[#EAE6F3]'}`}>
                  <div>
                    <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>
                      Uang Muka
                    </p>
                    <p className={`text-sm font-bold tabular-nums mt-0.5 ${isDarkMode ? 'text-white' : 'text-[#1D1B24]'}`}>
                      {formatRupiah(uangMuka)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>
                      Pendanaan
                    </p>
                    <p className={`text-sm font-bold tabular-nums mt-0.5 ${isDarkMode ? 'text-violet-300' : 'text-[#6D4EC6]'}`}>
                      {formatRupiah(pendanaan)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'}`}>
                  Opsi Cicilan Mingguan
                </h3>
                <div className={`rounded-xl border divide-y ${isDarkMode ? 'bg-[#1C1B28] border-white/8 divide-white/8' : 'bg-white border-[#EAE6F3] divide-[#EAE6F3]'}`}>
                  {weeklyTenors.map((t, i) => (
                    <div key={`w-${i}`} className="px-4 py-3 flex justify-between items-center">
                      <div>
                        <p className={`text-xs font-bold ${isDarkMode ? 'text-white' : 'text-[#1D1B24]'}`}>{t.label}</p>
                        <p className={`text-[10px] tabular-nums mt-0.5 ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>
                          Total: {formatRupiah(calculateTotal(pendanaan, t.interest))}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-[10px] ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>Per Minggu</p>
                        <p className={`text-sm font-bold tabular-nums ${isDarkMode ? 'text-violet-300' : 'text-[#6D4EC6]'}`}>
                          {formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'}`}>
                  Opsi Cicilan Bulanan
                </h3>
                <div className={`rounded-xl border divide-y ${isDarkMode ? 'bg-[#1C1B28] border-white/8 divide-white/8' : 'bg-white border-[#EAE6F3] divide-[#EAE6F3]'}`}>
                  {monthlyTenors.map((t, i) => (
                    <div key={`m-${i}`} className="px-4 py-3 flex justify-between items-center">
                      <div>
                        <p className={`text-xs font-bold ${isDarkMode ? 'text-white' : 'text-[#1D1B24]'}`}>{t.label}</p>
                        <p className={`text-[10px] tabular-nums mt-0.5 ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>
                          Total: {formatRupiah(calculateTotal(pendanaan, t.interest))}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-[10px] ${isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'}`}>Per Bulan</p>
                        <p className={`text-sm font-bold tabular-nums ${isDarkMode ? 'text-violet-300' : 'text-[#6D4EC6]'}`}>
                          {formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`pt-3.5 border-t flex items-center justify-between text-[10px] ${isDarkMode ? 'border-white/8 text-[#8F89A3]' : 'border-[#EFEBF7] text-[#847E96]'}`}>
                <span className={`font-bold ${isDarkMode ? 'text-stone-200' : 'text-[#1D1B24]'}`}>Mitra Finance 99</span>
                <span>Angka dapat berubah sesuai kesepakatan</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-[#1B1A24] border-t border-stone-200/80 dark:border-white/10 shrink-0 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={shareToWA}
            className="w-full bg-primary hover:bg-primary-light text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <MessageCircle className="w-4 h-4" />
            {isProcessing ? 'Memproses Gambar...' : 'Bagikan ke WhatsApp'}
          </button>
          <button
            type="button"
            disabled={isDownloading}
            onClick={downloadImage}
            className="w-full bg-stone-100 dark:bg-white/5 hover:bg-stone-200/70 dark:hover:bg-white/10 text-stone-700 dark:text-stone-200 border border-stone-200/80 dark:border-white/10 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isDownloading ? 'Menyimpan...' : 'Simpan Gambar'}
          </button>
        </div>
      </div>
    </div>
  );
};
