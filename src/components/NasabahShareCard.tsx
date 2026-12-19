import React, { useMemo, useRef, useState, useEffect } from 'react';
import { toPng } from 'html-to-image';
import { formatRupiah, formatDisplayDate } from '../lib/formulas';
import { Nasabah, Angsuran } from '../types';
import {
  Building2,
  CheckCircle2,
  Download,
  MessageCircle,
  Moon,
  Sun,
  X as XIcon,
  Check
} from 'lucide-react';
import { useSettings } from '../hooks/useSettings';

interface NasabahShareCardProps {
  nasabah: Nasabah;
  history?: Angsuran[];
  onClose: () => void;
  isLunas?: boolean;
}

export const NasabahShareCard: React.FC<NasabahShareCardProps> = ({
  nasabah,
  history = [],
  onClose,
  isLunas = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const { settings } = useSettings();

  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const isDark =
      document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDarkMode(isDark);
  }, []);

  const lunasPercentage = Math.min(100, Math.max(0, Math.round(nasabah.progress_persen || 0)));
  const sisaMinggu = Math.max(0, nasabah.sisa_angsuran || 0);
  const angsuranTerbayar = Math.max(0, nasabah.angsuran_terbayar || 0);
  const totalAngsuran = Math.max(0, nasabah.jumlah_angsuran || 0);

  // Pilih pembayaran terakhir paling akurat berdasarkan angsuran_ke tertinggi
  const latestPayment = useMemo(() => {
    if (!history || history.length === 0) return null;
    return [...history].sort((a, b) => (b.angsuran_ke || 0) - (a.angsuran_ke || 0))[0];
  }, [history]);

  const paymentByStep = useMemo(() => {
    const map = new Map<number, Angsuran>();
    history.forEach((h) => {
      if (h.angsuran_ke) map.set(h.angsuran_ke, h);
    });
    return map;
  }, [history]);

  const generateCardPng = async (): Promise<string> => {
    if (!cardRef.current) {
      throw new Error('Elemen kartu belum siap.');
    }
    const bg = isLunas ? '#FFFFFF' : isDarkMode ? '#14131D' : '#FFFFFF';
    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: bg,
    });
  };

  const shareToWA = async () => {
    if (cardRef.current === null || isProcessing) return;
    setIsProcessing(true);

    try {
      const dataUrl = await generateCardPng();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const safeName = (nasabah.nama || 'Nasabah').replace(/\s+/g, '-');
      const file = new File([blob], `Status-${safeName}.png`, { type: 'image/png' });

      const text = isLunas
        ? `Selamat ${nasabah.nama}! Angsuran ${nasabah.barang} Anda di Mitra Finance 99 telah LUNAS TOTAL. Berikut sertifikat pelunasannya.`
        : `Halo ${nasabah.nama}, berikut adalah update status angsuran Anda di Mitra Finance 99.\n\nBarang: ${nasabah.barang}\nCicilan Ke: ${angsuranTerbayar}\nSisa Angsuran: ${sisaMinggu} Minggu\nCicilan Per Minggu: ${formatRupiah(nasabah.rp_per_angsuran)}\nSisa Cicilan: ${formatRupiah(nasabah.sisa_hutang)}\n\nTerima kasih atas kepercayaannya!`;

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Status Angsuran',
          text,
        });
      } else {
        const waLink = 'https://wa.me/?text=' + encodeURIComponent(text);
        window.open(waLink, '_blank');

        const link = document.createElement('a');
        link.download = `Status-MitraFinance-${safeName}.png`;
        link.href = dataUrl;
        link.click();

        alert('Browser Anda tidak mendukung share gambar langsung. Gambar telah diunduh, silakan lampirkan di WhatsApp.');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Failed to share/generate image', err);
      alert('Gagal memproses gambar untuk dibagikan. Silakan coba simpan gambar ke galeri.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = async () => {
    if (cardRef.current === null || isDownloading) return;
    setIsDownloading(true);

    try {
      const dataUrl = await generateCardPng();
      const safeName = (nasabah.nama || 'Nasabah').replace(/\s+/g, '-');
      const link = document.createElement('a');
      link.download = `Status-MitraFinance-${safeName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate image', err);
      alert('Gagal menyimpan gambar. Silakan coba lagi.');
    } finally {
      setIsDownloading(false);
    }
  };

  // Circular gauge geometry
  const size = 104;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (lunasPercentage / 100) * circumference;

  const statusBadgeStyle =
    nasabah.status === 'LUNAS'
      ? isDarkMode
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : nasabah.status === 'MENUNGGAK'
      ? isDarkMode
        ? 'bg-red-500/15 text-red-300 border-red-500/25'
        : 'bg-red-50 text-red-700 border-red-200'
      : isDarkMode
      ? 'bg-violet-500/15 text-violet-300 border-violet-400/25'
      : 'bg-violet-50 text-[#6D4EC6] border-violet-200';

  const gridColsClass = totalAngsuran > 16 ? 'grid-cols-5' : 'grid-cols-4';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-stone-950/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#1B1A24] border border-stone-200 dark:border-white/10 rounded-2xl w-full max-w-[460px] overflow-hidden shadow-xl flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-stone-200/80 dark:border-white/10 flex justify-between items-center bg-[#F8F7FA] dark:bg-[#16151E] shrink-0">
          <div>
            <h3 className="font-bold text-base text-stone-900 dark:text-white tracking-tight leading-tight">
              Status Cicilan
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
              Preview gambar yang akan dibagikan
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {!isLunas && (
              <button
                type="button"
                onClick={() => setIsDarkMode((prev) => !prev)}
                aria-label="Ubah tema kartu"
                title={isDarkMode ? 'Beralih ke kartu terang' : 'Beralih ke kartu gelap'}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1B1A24] text-stone-600 dark:text-stone-300 hover:text-primary transition-colors"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              aria-label="Tutup preview"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="w-9 h-9 flex items-center justify-center hover:bg-stone-200/70 dark:hover:bg-white/10 rounded-lg transition-colors text-stone-500 hover:text-stone-900 dark:hover:text-white"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Preview Area */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 custom-scrollbar bg-[#EFECF5] dark:bg-[#0D0C12]">
          {isLunas ? (
            /* MODERN LUNAS CERTIFICATE CARD */
            <div
              ref={cardRef}
              className="bg-white text-[#1D1B24] w-full max-w-[420px] mx-auto rounded-2xl p-7 border border-[#E5E0F2] relative overflow-hidden"
            >
              <div className="h-1.5 w-full bg-[#7E60D6] absolute top-0 left-0" />

              <div className="flex items-center justify-between pt-2 pb-5 border-b border-[#EFEBF7]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#7E60D6] text-white flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#1D1B24] leading-tight">Mitra Finance 99</p>
                    <p className="text-[10px] text-[#7A748B]">Sertifikat Pelunasan</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Lunas Total
                </span>
              </div>

              <div className="py-6 text-center space-y-2">
                <p className="text-[11px] font-medium text-[#7A748B]">Diberikan kepada</p>
                <h2 className="text-2xl font-bold tracking-tight text-[#1D1B24] uppercase">
                  {nasabah.nama}
                </h2>
                <p className="text-xs font-semibold text-[#6D4EC6] uppercase tracking-wider">
                  {nasabah.barang}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8F7FA] border border-[#E8E5F0] grid grid-cols-2 divide-x divide-[#E8E5F0] mb-6">
                <div className="p-4 text-center">
                  <p className="text-[10px] font-semibold text-[#7A748B] uppercase tracking-wider">Total Angsuran</p>
                  <p className="text-lg font-bold text-[#1D1B24] tabular-nums mt-1">
                    {nasabah.jumlah_angsuran} Minggu
                  </p>
                </div>
                <div className="p-4 text-center">
                  <p className="text-[10px] font-semibold text-[#7A748B] uppercase tracking-wider">Sisa Cicilan</p>
                  <p className="text-lg font-bold text-emerald-600 tabular-nums mt-1">Rp 0</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#EFEBF7]">
                <div>
                  <p className="text-[10px] text-[#7A748B] uppercase tracking-wider">Dokumen Sah</p>
                  <p className="text-xs font-bold text-[#1D1B24] mt-0.5">Admin Mitra Finance 99</p>
                </div>
                <div className="px-3 py-1 rounded-md border border-[#7E60D6]/40 text-[#6D4EC6] text-[10px] font-bold uppercase tracking-widest">
                  Terverifikasi
                </div>
              </div>
            </div>
          ) : (
            /* MODERN DIGITAL STATEMENT CARD */
            <div
              ref={cardRef}
              className={`w-full max-w-[420px] mx-auto rounded-2xl overflow-hidden border transition-colors ${
                isDarkMode
                  ? 'bg-[#14131D] text-[#F4F3F8] border-white/10'
                  : 'bg-white text-[#1D1B24] border-[#E6E2F0]'
              }`}
            >
              {/* Top Brand Accent Bar */}
              <div className="h-1 w-full bg-[#8D72E1]" />

              <div className="p-5 sm:p-6 space-y-5">
                {/* Brand Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {settings?.logo_url ? (
                      <img
                        src={settings.logo_url}
                        alt="Logo"
                        crossOrigin="anonymous"
                        className="w-9 h-9 object-contain rounded-lg shrink-0"
                      />
                    ) : (
                      <div className="relative shrink-0">
                        <img
                          src="/logo.png"
                          alt="Logo"
                          className="w-9 h-9 object-contain rounded-lg"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                            (e.target as HTMLImageElement).parentElement
                              ?.querySelector('.share-logo-placeholder')
                              ?.classList.remove('hidden');
                          }}
                        />
                        <div className="w-9 h-9 bg-[#7E60D6] rounded-lg flex items-center justify-center share-logo-placeholder hidden">
                          <Building2 className="w-4 h-4 text-white" />
                        </div>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold tracking-tight leading-tight truncate ${
                          isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                        }`}
                      >
                        Mitra Finance 99
                      </p>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                        }`}
                      >
                        Berkembang, Bertumbuh, Berinovasi
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border shrink-0 ${statusBadgeStyle}`}
                  >
                    {nasabah.status}
                  </span>
                </div>

                {/* Main Statement Block */}
                <div
                  className={`rounded-xl p-4 sm:p-5 border space-y-4 ${
                    isDarkMode
                      ? 'bg-[#1C1B28] border-white/8'
                      : 'bg-[#FAF9FC] border-[#EAE6F3]'
                  }`}
                >
                  {/* Customer Identity */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-1 h-4 rounded-full bg-[#8D72E1] shrink-0" />
                        <h2
                          className={`text-xl font-bold tracking-tight uppercase truncate ${
                            isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                          }`}
                        >
                          {nasabah.nama}
                        </h2>
                      </div>
                      <p
                        className={`text-xs font-medium uppercase tracking-wider mt-1 pl-3 truncate ${
                          isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'
                        }`}
                      >
                        {nasabah.barang}
                      </p>
                    </div>
                  </div>

                  {/* Last Payment Strip */}
                  {latestPayment && (
                    <div
                      className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                        isDarkMode
                          ? 'bg-[#14131D] border-white/8'
                          : 'bg-white border-[#EAE6F3]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-[9px] font-semibold uppercase tracking-wider ${
                            isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'
                          }`}
                        >
                          Pembayaran Terakhir
                        </p>
                        <p
                          className={`text-xs font-semibold tabular-nums mt-0.5 truncate ${
                            isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                          }`}
                        >
                          {formatDisplayDate(latestPayment.tanggal_bayar)} (MGU {latestPayment.angsuran_ke})
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Verified</span>
                      </div>
                    </div>
                  )}

                  {/* Progress Ring + Sisa Cicilan */}
                  <div className="flex items-center gap-5 py-1">
                    <div className="relative shrink-0" style={{ width: size, height: size }}>
                      <svg width={size} height={size} className="-rotate-90">
                        <circle
                          cx={size / 2}
                          cy={size / 2}
                          r={radius}
                          stroke={isDarkMode ? 'rgba(255,255,255,0.09)' : '#E8E4F2'}
                          strokeWidth={strokeWidth}
                          fill="transparent"
                        />
                        <circle
                          cx={size / 2}
                          cy={size / 2}
                          r={radius}
                          stroke={lunasPercentage >= 100 ? '#22C55E' : '#8D72E1'}
                          strokeWidth={strokeWidth}
                          fill="transparent"
                          strokeDasharray={circumference}
                          strokeDashoffset={offset}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span
                          className={`text-xl font-bold tabular-nums leading-none ${
                            isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                          }`}
                        >
                          {lunasPercentage}%
                        </span>
                        <span
                          className={`text-[9px] font-semibold uppercase tracking-wider mt-1 ${
                            isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                          }`}
                        >
                          Lunas
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                        }`}
                      >
                        Sisa Cicilan
                      </p>
                      <p
                        className={`text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums leading-tight mt-0.5 truncate ${
                          isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                        }`}
                      >
                        {formatRupiah(nasabah.sisa_hutang)}
                      </p>
                      <p
                        className={`text-xs mt-1.5 ${
                          isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'
                        }`}
                      >
                        Tersisa{' '}
                        <span
                          className={`font-semibold tabular-nums ${
                            isDarkMode ? 'text-violet-300' : 'text-[#6D4EC6]'
                          }`}
                        >
                          {sisaMinggu} minggu lagi
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Unified 2x2 Key Metrics Grid */}
                  <div
                    className={`rounded-lg border grid grid-cols-2 divide-x divide-y ${
                      isDarkMode
                        ? 'bg-[#14131D] border-white/8 divide-white/8'
                        : 'bg-white border-[#EAE6F3] divide-[#EAE6F3]'
                    }`}
                  >
                    <div className="p-3">
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'
                        }`}
                      >
                        Cicilan Ke
                      </p>
                      <p
                        className={`text-base font-bold tabular-nums mt-0.5 ${
                          isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                        }`}
                      >
                        {angsuranTerbayar}
                      </p>
                    </div>
                    <div className="p-3">
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'
                        }`}
                      >
                        Cicilan / MGU
                      </p>
                      <p
                        className={`text-base font-bold tabular-nums mt-0.5 truncate ${
                          isDarkMode ? 'text-white' : 'text-[#1D1B24]'
                        }`}
                      >
                        {formatRupiah(nasabah.rp_per_angsuran)}
                      </p>
                    </div>
                    <div className="p-3">
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'
                        }`}
                      >
                        Tenor
                      </p>
                      <p
                        className={`text-sm font-bold tabular-nums mt-0.5 ${
                          isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                        }`}
                      >
                        {totalAngsuran}{' '}
                        <span
                          className={`text-xs font-medium ${
                            isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                          }`}
                        >
                          Minggu
                        </span>
                      </p>
                    </div>
                    <div className="p-3">
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#8F89A3]' : 'text-[#847E96]'
                        }`}
                      >
                        Sisa Cicilan
                      </p>
                      <p
                        className={`text-sm font-bold tabular-nums mt-0.5 ${
                          isDarkMode ? 'text-violet-300' : 'text-[#6D4EC6]'
                        }`}
                      >
                        {sisaMinggu}{' '}
                        <span
                          className={`text-xs font-medium ${
                            isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                          }`}
                        >
                          Minggu
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Timeline Angsuran */}
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#8D72E1]" />
                      <p
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isDarkMode ? 'text-[#A6A0B8]' : 'text-[#6E6880]'
                        }`}
                      >
                        Timeline Angsuran
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isDarkMode ? 'text-[#9C97AD]' : 'text-[#7A748B]'
                      }`}
                    >
                      {angsuranTerbayar}/{totalAngsuran} lunas
                    </span>
                  </div>

                  <div className={`grid ${gridColsClass} gap-x-2 gap-y-3.5`}>
                    {Array.from({ length: totalAngsuran }).map((_, i) => {
                      const stepNum = i + 1;
                      const isPaid = stepNum <= angsuranTerbayar;
                      const isNext = stepNum === angsuranTerbayar + 1;
                      const payment = paymentByStep.get(stepNum);
                      const payDate = payment ? payment.tanggal_bayar : null;

                      return (
                        <div key={stepNum} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold tabular-nums border ${
                              isPaid
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : isNext
                                ? isDarkMode
                                  ? 'bg-[#8D72E1]/20 border-[#A78BFA] text-violet-200'
                                  : 'bg-violet-50 border-[#7E60D6] text-[#6D4EC6]'
                                : isDarkMode
                                ? 'bg-white/[0.03] border-white/10 text-[#6F6A82]'
                                : 'bg-[#F8F7FA] border-[#E6E2F0] text-[#9A94AC]'
                            }`}
                          >
                            {isPaid ? <Check className="w-4 h-4 stroke-[2.5]" /> : stepNum}
                          </div>
                          <div className="flex flex-col items-center text-center">
                            <span
                              className={`text-[9px] font-semibold uppercase tracking-wide leading-none ${
                                isPaid
                                  ? isDarkMode
                                    ? 'text-stone-200'
                                    : 'text-[#1D1B24]'
                                  : isNext
                                  ? isDarkMode
                                    ? 'text-violet-300'
                                    : 'text-[#6D4EC6]'
                                  : isDarkMode
                                  ? 'text-[#76708A]'
                                  : 'text-[#8C869E]'
                              }`}
                            >
                              MGU {stepNum}
                            </span>
                            {payDate && (
                              <span
                                className={`text-[8px] font-semibold tabular-nums mt-1 px-1.5 py-0.5 rounded leading-none whitespace-nowrap ${
                                  isDarkMode
                                    ? 'bg-emerald-500/12 text-emerald-300'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {formatDisplayDate(payDate)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  className={`pt-4 border-t flex items-center justify-between text-[10px] ${
                    isDarkMode
                      ? 'border-white/8 text-[#8F89A3]'
                      : 'border-[#EFEBF7] text-[#847E96]'
                  }`}
                >
                  <span className={`font-bold ${isDarkMode ? 'text-stone-200' : 'text-[#1D1B24]'}`}>
                    Mitra Finance 99
                  </span>
                  <span className="uppercase tracking-wider">Official Digital Statement</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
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
            {isDownloading ? 'Menyimpan...' : 'Simpan Gambar ke Galeri'}
          </button>
        </div>
      </div>
    </div>
  );
};
