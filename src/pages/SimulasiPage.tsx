import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { formatRupiah } from '../lib/formulas';
import { TrendingUp, Calendar, Clock, DollarSign, Wallet, Share2 } from 'lucide-react';
import { SimulasiShareCard } from '../components/SimulasiShareCard';

const SimulasiPage: React.FC = () => {
  const location = useLocation();
  const [harga, setHarga] = useState(0);
  const [uangMuka, setUangMuka] = useState(0);
  const [showShareModal, setShowShareModal] = useState(false);

  const [localHarga, setLocalHarga] = useState(formatRupiah(0));
  const [localUangMuka, setLocalUangMuka] = useState(formatRupiah(0));

  useEffect(() => {
    setHarga(0);
    setUangMuka(0);
    setLocalHarga(formatRupiah(0));
    setLocalUangMuka(formatRupiah(0));
    setShowShareModal(false);

    return () => {
      setHarga(0);
      setUangMuka(0);
      setLocalHarga(formatRupiah(0));
      setLocalUangMuka(formatRupiah(0));
      setShowShareModal(false);
    };
  }, [location.key]);

  const pendanaan = useMemo(() => Math.max(0, harga - uangMuka), [harga, uangMuka]);

  const weeklyTenors = [
    { label: '8 Minggu', masa: '(8X)', interest: 0.30, tenor: 8 },
    { label: '10 Minggu', masa: '(10X)', interest: 0.32, tenor: 10 },
    { label: '12 Minggu', masa: '(12X)', interest: 0.34, tenor: 12 },
    { label: '15 Minggu', masa: '(15X)', interest: 0.35, tenor: 15 },
  ];

  const monthlyTenors = [
    { label: '4 Bulan', masa: '(4X)', interest: 0.35, tenor: 4 },
    { label: '5 Bulan', masa: '(5X)', interest: 0.36, tenor: 5 },
    { label: '6 Bulan', masa: '(6X)', interest: 0.38, tenor: 6 },
    { label: '10 Bulan', masa: '(10X)', interest: 0.40, tenor: 10 },
  ];

  const calculateCicilan = (principal: number, interest: number, tenor: number) => {
    const total = principal + (principal * interest);
    return Math.round(total / tenor);
  };

  const calculateTotal = (principal: number, interest: number) => {
    return Math.round(principal + (principal * interest));
  };

  const calculateProfit = (principal: number, interest: number) => {
    return Math.round(principal * interest);
  };

  const handleChangeHarga = (val: string) => {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw) || 0;
    setLocalHarga(formatRupiah(num));
    setHarga(num);
  };

  const handleChangeDP = (val: string) => {
    const raw = val.replace(/[^0-9]/g, '');
    const num = parseInt(raw) || 0;
    setLocalUangMuka(formatRupiah(num));
    setUangMuka(num);
  };

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-stone-200/80 dark:border-white/10 pb-5">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">
            Simulasi Pembiayaan
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Hitung cicilan mingguan, bulanan, dan estimasi keuntungan secara otomatis.
          </p>
        </div>
        <button
          onClick={() => setShowShareModal(true)}
          className="bg-primary hover:bg-primary-light text-white font-semibold py-2.5 px-4 rounded-xl text-sm flex items-center gap-2 transition-colors"
        >
          <Share2 className="w-4 h-4" />
          Bagikan Simulasi
        </button>
      </header>

      {/* Inputs */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass p-5 rounded-2xl space-y-2.5">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">Harga Barang</label>
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={localHarga}
            onFocus={e => { if (harga === 0) e.currentTarget.select(); }}
            onChange={e => handleChangeHarga(e.target.value)}
            className="w-full bg-transparent text-2xl font-bold text-stone-900 dark:text-white tabular-nums outline-none border-b border-stone-200 dark:border-white/10 focus:border-primary pb-1 transition-colors"
          />
          <p className="text-[11px] text-stone-400">Contoh: 1.500.000</p>
        </div>

        <div className="glass p-5 rounded-2xl space-y-2.5">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" />
            <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">Uang Muka (DP)</label>
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={localUangMuka}
            onFocus={e => { if (uangMuka === 0) e.currentTarget.select(); }}
            onChange={e => handleChangeDP(e.target.value)}
            className="w-full bg-transparent text-2xl font-bold text-stone-900 dark:text-white tabular-nums outline-none border-b border-stone-200 dark:border-white/10 focus:border-primary pb-1 transition-colors"
          />
          <p className="text-[11px] text-stone-400">DP awal transaksi</p>
        </div>

        <div className="p-5 rounded-2xl bg-primary text-white space-y-2.5 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-violet-200" />
            <span className="text-xs font-semibold text-violet-100">Total Pendanaan</span>
          </div>
          <h3 className="text-2xl font-bold tabular-nums">{formatRupiah(pendanaan)}</h3>
          <p className="text-[11px] text-violet-100/85">Harga Barang − Uang Muka</p>
        </div>
      </section>

      {/* Weekly & Monthly Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200/80 dark:border-white/10 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
              Simulasi Mingguan (8X – 15X)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[440px]">
              <thead className="bg-stone-50 dark:bg-white/5 border-b border-stone-100 dark:border-white/5">
                <tr className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Tenor</th>
                  <th className="px-5 py-3 text-right">Bunga</th>
                  <th className="px-5 py-3 text-right">Cicilan/MGU</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {weeklyTenors.map((t, i) => (
                  <tr key={i} className="hover:bg-stone-50/70 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-medium text-stone-900 dark:text-white">
                      {t.label} <span className="text-xs text-stone-400 ml-0.5">{t.masa}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                      {(t.interest * 100)}%
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm font-bold text-primary dark:text-violet-300 tabular-nums">
                      {formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                      {formatRupiah(calculateTotal(pendanaan, t.interest))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="glass rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-200/80 dark:border-white/10 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
              Simulasi Bulanan (4X – 10X)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[440px]">
              <thead className="bg-stone-50 dark:bg-white/5 border-b border-stone-100 dark:border-white/5">
                <tr className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Tenor</th>
                  <th className="px-5 py-3 text-right">Bunga</th>
                  <th className="px-5 py-3 text-right">Cicilan/Bulan</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                {monthlyTenors.map((t, i) => (
                  <tr key={i} className="hover:bg-stone-50/70 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-medium text-stone-900 dark:text-white">
                      {t.label} <span className="text-xs text-stone-400 ml-0.5">{t.masa}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                      {(t.interest * 100)}%
                    </td>
                    <td className="px-5 py-3.5 text-right text-sm font-bold text-primary dark:text-violet-300 tabular-nums">
                      {formatRupiah(calculateCicilan(pendanaan, t.interest, t.tenor))}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                      {formatRupiah(calculateTotal(pendanaan, t.interest))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Profit Analysis */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          Analisis Keuntungan (Profit)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="glass p-5 rounded-2xl">
            <h4 className="text-xs font-semibold text-stone-500 uppercase tracking-wider pb-3 border-b border-stone-100 dark:border-white/5">
              Profit Mingguan
            </h4>
            <div className="divide-y divide-stone-100 dark:divide-white/5">
              {weeklyTenors.map((t, i) => (
                <div key={i} className="flex justify-between items-center py-3 first:pt-3 last:pb-0">
                  <div>
                    <p className="text-xs text-stone-500">{t.label}</p>
                    <p className="font-semibold text-sm text-stone-900 dark:text-white tabular-nums">
                      {formatRupiah(calculateProfit(pendanaan, t.interest))}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-stone-400">Per Cicilan</p>
                    <p className="font-bold text-sm text-primary dark:text-violet-300 tabular-nums">
                      {formatRupiah(calculateProfit(pendanaan, t.interest) / t.tenor)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass p-5 rounded-2xl">
            <h4 className="text-xs font-semibold text-stone-500 uppercase tracking-wider pb-3 border-b border-stone-100 dark:border-white/5">
              Profit Bulanan
            </h4>
            <div className="divide-y divide-stone-100 dark:divide-white/5">
              {monthlyTenors.map((t, i) => (
                <div key={i} className="flex justify-between items-center py-3 first:pt-3 last:pb-0">
                  <div>
                    <p className="text-xs text-stone-500">{t.label}</p>
                    <p className="font-semibold text-sm text-stone-900 dark:text-white tabular-nums">
                      {formatRupiah(calculateProfit(pendanaan, t.interest))}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-stone-400">Per Cicilan</p>
                    <p className="font-bold text-sm text-primary dark:text-violet-300 tabular-nums">
                      {formatRupiah(calculateProfit(pendanaan, t.interest) / t.tenor)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {showShareModal && (
        <SimulasiShareCard
          harga={harga}
          uangMuka={uangMuka}
          pendanaan={pendanaan}
          weeklyTenors={weeklyTenors}
          monthlyTenors={monthlyTenors}
          calculateCicilan={calculateCicilan}
          calculateTotal={calculateTotal}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};

export default SimulasiPage;
