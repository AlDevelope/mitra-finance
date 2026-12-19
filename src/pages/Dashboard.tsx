import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useKeuangan } from '../hooks/useKeuangan';
import { useSettings } from '../hooks/useSettings';
import { formatRupiah, formatDisplayDate } from '../lib/formulas';
import {
  Users,
  TrendingUp,
  ArrowUpRight,
  Map as MapIcon,
  Hammer,
  PieChart as PieIcon,
  BarChart3
} from 'lucide-react';
import { collection, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { Nasabah, NasabahStatus, NotificationType } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { cn } from '../lib/utils';
import { useAngsuran } from '../hooks/useAngsuran';

const Dashboard: React.FC = () => {
  const { data: keuangan, loading: keuanganLoading, error: keuanganError } = useKeuangan();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const { logs } = useAngsuran();
  const [totalNasabah, setTotalNasabah] = useState(0);
  const [activeNasabah, setActiveNasabah] = useState(0);
  const [lunasNasabah, setLunasNasabah] = useState(0);
  const [totalSisaHutang, setTotalSisaHutang] = useState(0);
  const [nasabahError, setNasabahError] = useState<string | null>(null);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [chartType, setChartType] = useState<'keuangan' | 'properti' | 'keuntungan' | 'trend'>('trend');

  const trendData = React.useMemo(() => {
    const ascLogs = [...logs].reverse();
    return ascLogs.slice(-20).map((l) => ({
      name: l.tanggal.substring(0, 10),
      Kenaikan: l.masuk || 0,
      Penurunan: l.keluar || 0,
    }));
  }, [logs]);

  const labels = {
    uang_tanah_lama: settings?.category_labels?.uang_tanah_lama || 'Tanah Lama',
    uang_tanah_baru: settings?.category_labels?.uang_tanah_baru || 'Tanah Baru',
    uang_cash: settings?.category_labels?.uang_cash || 'Uang Cash',
    uang_nasabah: settings?.category_labels?.uang_nasabah || 'Uang Nasabah',
    uang_bank_neo: settings?.category_labels?.uang_bank_neo || 'Uang Bank Neo',
    uang_dipinjamkan: settings?.category_labels?.uang_dipinjamkan || 'Uang Dipinjamkan',
    total_keuntungan: settings?.category_labels?.total_keuntungan || 'Total Untung',
    uang_stokbit: settings?.category_labels?.uang_stokbit || 'Aset Stokbit (M3110)',
    uang_renov: settings?.category_labels?.uang_renov || 'Dana Renovasi'
  };

  useEffect(() => {
    let unsubNotifs = () => {};

    import('firebase/firestore').then(({ query, collection, orderBy, limit, onSnapshot }) => {
      const q = query(collection(db, 'notifications'), orderBy('created_at', 'desc'), limit(5));
      unsubNotifs = onSnapshot(q, (snap) => {
        setRecentActivities(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }).catch(console.error);

    const unsub = onSnapshot(collection(db, 'nasabah'), (snap) => {
      const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Nasabah));
      setTotalNasabah(snap.size);

      const active = docs.filter(d => d.status !== NasabahStatus.LUNAS).length;
      const lunas = docs.filter(d => d.status === NasabahStatus.LUNAS).length;
      const sisaHutang = docs.reduce((acc, curr) => acc + (curr.sisa_hutang || 0), 0);

      setActiveNasabah(active);
      setLunasNasabah(lunas);
      setTotalSisaHutang(sisaHutang);

      docs.forEach(async (n) => {
        if (n.status === NasabahStatus.AKTIF) {
          const lastUpdate = n.updated_at?.toDate() || n.created_at?.toDate() || new Date();
          const diffDays = Math.floor((new Date().getTime() - lastUpdate.getTime()) / (1000 * 3600 * 24));

          if (diffDays >= 7) {
            const todayStr = new Date().toISOString().split('T')[0];
            const notifId = `due_${n.id}_${todayStr}`;

            try {
              await setDoc(doc(db, 'notifications', notifId), {
                title: 'Waktunya Bayar!',
                message: `Nasabah ${n.nama} (${n.barang}) sudah masuk waktu bayar mingguan (Sudah ${diffDays} hari sejak transaksi terakhir).`,
                type: NotificationType.WARNING,
                is_read: false,
                created_at: serverTimestamp()
              }, { merge: true });
            } catch (e) {
              console.error("Error creating due notification", e);
            }
          }
        }
      });
    }, (err) => {
      console.error("Dashboard Nasabah Error:", err);
      setNasabahError(err.message);
      handleFirestoreError(err, OperationType.LIST, 'nasabah');
    });
    return () => {
      unsub();
      unsubNotifs();
    };
  }, [settings]);

  if (keuanganLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-stone-500 font-medium">Memuat ringkasan dashboard...</p>
    </div>
  );

  if (keuanganError || nasabahError) return (
    <div className="p-8 glass rounded-2xl text-center space-y-4 max-w-xl mx-auto">
      <h3 className="text-lg font-bold text-danger">Akses Database Terbatas</h3>
      <p className="text-sm text-stone-500">
        Database menolak akses. Ini biasanya terjadi jika:
      </p>
      <ul className="text-left text-xs text-stone-500 space-y-1.5 max-w-sm mx-auto list-disc pl-4">
        <li>Fitur <b>"Email/Password"</b> belum diaktifkan di Firebase Console.</li>
        <li>Anda belum masuk (Login) dengan akun yang valid.</li>
        <li>Koneksi internet terputus.</li>
      </ul>
      <div className="text-[11px] text-stone-500 bg-stone-50 dark:bg-white/5 p-3 rounded-xl font-mono text-left overflow-auto max-h-32">
        Error Log: {keuanganError || nasabahError}
      </div>
      <div className="flex gap-3 justify-center pt-2">
        <button onClick={() => window.location.reload()} className="px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-light transition-colors">
          Refresh Halaman
        </button>
        <button
          onClick={async () => {
            localStorage.removeItem('MF99_DEMO_MODE');
            try { await signOut(auth); } catch (e) {}
            navigate('/login', { replace: true });
          }}
          className="px-4 py-2.5 border border-stone-200 dark:border-white/10 rounded-xl font-semibold text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
        >
          Kembali ke Login
        </button>
      </div>
    </div>
  );

  // Rumus keuangan (dipertahankan persis)
  const calculatedUangDipinjamkan = Number(keuangan?.uang_tanah_lama || 0) +
                                    Number(keuangan?.uang_tanah_baru || 0) +
                                    Number(keuangan?.uang_stokbit || 0) +
                                    Number(keuangan?.uang_renov || 0);

  const calculatedBankNeo = Number(keuangan?.uang_cash || 0) - calculatedUangDipinjamkan;

  const calculatedTotalUntung = totalSisaHutang + calculatedBankNeo + calculatedUangDipinjamkan;

  const primaryHighlights = [
    { label: labels.total_keuntungan, value: calculatedTotalUntung, emphasis: true, hint: 'Akumulasi piutang, Bank Neo & dipinjamkan' },
    { label: labels.uang_cash, value: keuangan?.uang_cash || 0, emphasis: false, hint: 'Saldo kas tersedia' },
    { label: labels.uang_nasabah, value: totalSisaHutang, emphasis: false, hint: `${activeNasabah} nasabah aktif` },
  ];

  const secondaryStats: Array<{ label: string; value: number; isCurrency?: boolean }> = [
    { label: labels.uang_bank_neo, value: calculatedBankNeo },
    { label: labels.uang_dipinjamkan, value: calculatedUangDipinjamkan },
    { label: 'Total Nasabah', value: totalNasabah, isCurrency: false },
    { label: labels.uang_tanah_lama, value: keuangan?.uang_tanah_lama || 0 },
    { label: labels.uang_tanah_baru, value: keuangan?.uang_tanah_baru || 0 },
    ...(settings?.custom_categories || []).map(c => ({
      label: c.label,
      value: Number(keuangan?.[c.id] || 0),
      isCurrency: true
    }))
  ];

  const pieData = [
    { name: 'Aktif', value: activeNasabah, color: '#7E60D6' },
    { name: 'Lunas', value: lunasNasabah, color: '#16A34A' },
  ];

  const barData = [
    { name: 'Cash', value: keuangan?.uang_cash || 0 },
    { name: 'Neo', value: calculatedBankNeo },
    { name: 'Dipinjam', value: calculatedUangDipinjamkan },
  ];

  const landData = [
    { name: labels.uang_tanah_lama, value: keuangan?.uang_tanah_lama || 0 },
    { name: labels.uang_tanah_baru, value: keuangan?.uang_tanah_baru || 0 },
    { name: 'Stokbit', value: keuangan?.uang_stokbit || 0 },
    { name: 'Renov', value: keuangan?.uang_renov || 0 }
  ];

  const profitData = [
    { name: 'Nasabah', value: totalSisaHutang },
    { name: 'Neo', value: calculatedBankNeo },
    { name: 'Dipinjam', value: calculatedUangDipinjamkan },
  ];

  const getActiveChartData = (): any[] => {
    switch (chartType) {
      case 'properti': return landData;
      case 'keuntungan': return profitData;
      case 'trend': return trendData;
      case 'keuangan':
      default: return barData;
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200/80 dark:border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Mitra Finance 99
          </p>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white mt-0.5">
            Ringkasan Keuangan
          </h2>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Berkembang, Bertumbuh, Berinovasi
        </p>
      </header>

      {/* Primary Financial Ledger Strip */}
      <section className="glass rounded-2xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-stone-200/80 dark:divide-white/10">
        {primaryHighlights.map((item) => (
          <div key={item.label} className="p-5 md:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              {item.label}
            </p>
            <p
              className={cn(
                "text-2xl md:text-[26px] font-bold tracking-tight tabular-nums mt-1.5 truncate",
                item.emphasis ? "text-primary dark:text-violet-300" : "text-stone-900 dark:text-white"
              )}
            >
              {formatRupiah(item.value)}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              {item.hint}
            </p>
          </div>
        ))}
      </section>

      {/* Secondary Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {secondaryStats.map((stat) => (
          <div key={stat.label} className="glass p-4 rounded-xl">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400 truncate">
              {stat.label}
            </p>
            <p className="text-base md:text-lg font-bold text-stone-900 dark:text-white tabular-nums mt-1 truncate">
              {stat.isCurrency === false ? stat.value : formatRupiah(stat.value)}
            </p>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Financial Comparison */}
        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" />
              Perbandingan Aset Keuangan
            </h3>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as any)}
              className="px-3 py-1.5 bg-stone-50 dark:bg-[#22202D] border border-stone-200 dark:border-white/10 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-200 outline-none"
            >
              <option value="keuangan">Uang Cash, Neo &amp; Dipinjam</option>
              <option value="properti">Aset Properti &amp; Stokbit</option>
              <option value="keuntungan">Total Keuntungan</option>
              <option value="trend">Trend Keuangan</option>
            </select>
          </div>
          <div className="h-56 md:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={getActiveChartData()} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7E60D6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#7E60D6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorKenaikan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#15803D" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#15803D" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPenurunan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B91C1C" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#B91C1C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5DF" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fontWeight: 500, fill: '#78716C' }}
                  tickMargin={8}
                />
                <YAxis hide />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-[#1B1A24] p-3 rounded-xl shadow-md border border-stone-200 dark:border-white/10">
                          <p className="text-[11px] font-medium text-stone-500 mb-1.5">{label}</p>
                          {payload.map((entry: any, index: number) => (
                            <p key={index} className="text-xs font-bold tabular-nums" style={{ color: entry.color || entry.stroke }}>
                              {entry.name}: {formatRupiah(entry.value as number)}
                            </p>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                {chartType === 'trend' ? (
                  <>
                    <Area type="monotone" dataKey="Kenaikan" stroke="#15803D" fillOpacity={1} fill="url(#colorKenaikan)" strokeWidth={2} />
                    <Area type="monotone" dataKey="Penurunan" stroke="#B91C1C" fillOpacity={1} fill="url(#colorPenurunan)" strokeWidth={2} />
                  </>
                ) : (
                  <Area type="monotone" dataKey="value" stroke="#7E60D6" name="Jumlah" fillOpacity={1} fill="url(#colorValue)" strokeWidth={2} />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Nasabah Distribution */}
        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-4 flex flex-col justify-between">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2 mb-4">
            <PieIcon className="w-4 h-4 text-primary" />
            Distribusi Nasabah
          </h3>
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={76}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E7E5DF', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-2xl font-bold text-stone-900 dark:text-white tabular-nums">{totalNasabah}</p>
              <p className="text-[11px] text-stone-500 font-medium">Total</p>
            </div>
          </div>
          <div className="flex justify-center gap-6 pt-3 border-t border-stone-100 dark:border-white/5">
            {pieData.map(item => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                  {item.name}: <strong className="text-stone-900 dark:text-white">{item.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Property & Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-7">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2 mb-4">
            <MapIcon className="w-4 h-4 text-primary" />
            Nilai Aset Properti &amp; Alokasi
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={landData} layout="vertical" margin={{ left: 16, right: 12 }}>
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  axisLine={false}
                  tickLine={false}
                  width={90}
                  tick={{ fontSize: 12, fontWeight: 500, fill: '#57534E' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(126, 96, 214, 0.06)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-[#1B1A24] p-3 rounded-xl shadow-md border border-stone-200 dark:border-white/10">
                          <p className="text-[11px] font-medium text-stone-500 mb-0.5">{payload[0].payload.name}</p>
                          <p className="text-sm font-bold text-primary tabular-nums">{formatRupiah(payload[0].value as number)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="value" fill="#7E60D6" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-5 flex flex-col justify-between">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2 mb-4">
            <Hammer className="w-4 h-4 text-primary" />
            Pendukung Operasional
          </h3>
          <div className="divide-y divide-stone-200/80 dark:divide-white/10 flex-1 flex flex-col justify-center">
            <div className="py-4 first:pt-0 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{labels.uang_renov}</p>
                <p className="text-xl font-bold text-stone-900 dark:text-white tabular-nums mt-0.5">
                  {formatRupiah(keuangan?.uang_renov || 0)}
                </p>
              </div>
              <Hammer className="w-5 h-5 text-stone-400 shrink-0" />
            </div>
            <div className="py-4 last:pb-0 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{labels.uang_stokbit}</p>
                <p className="text-xl font-bold text-stone-900 dark:text-white tabular-nums mt-0.5">
                  {formatRupiah(keuangan?.uang_stokbit || 0)}
                </p>
              </div>
              <TrendingUp className="w-5 h-5 text-stone-400 shrink-0" />
            </div>
          </div>
        </section>
      </div>

      {/* Activities & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-8">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary" />
            Aktivitas Terbaru
          </h3>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-stone-400 py-6">Belum ada aktivitas tercatat.</p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-white/5">
              {recentActivities.map(act => (
                <div key={act.id} className="flex gap-3.5 items-start py-3.5 first:pt-0 last:pb-0">
                  <div
                    className={cn(
                      "w-2 h-2 rounded-full mt-2 shrink-0",
                      act.type === 'success' ? 'bg-success' : act.type === 'warning' ? 'bg-warning' : 'bg-primary'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900 dark:text-white truncate">{act.title}</p>
                      <span className="text-[11px] text-stone-400 shrink-0 tabular-nums">
                        {act.created_at?.toDate ? formatDisplayDate(act.created_at.toDate()) : 'Baru saja'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 leading-relaxed">{act.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="glass p-5 md:p-6 rounded-2xl lg:col-span-4">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-primary" />
            Akses Cepat
          </h3>
          <div className="space-y-2.5">
            <button
              onClick={() => navigate('/nasabah/tambah')}
              className="w-full px-4 py-3 bg-primary hover:bg-primary-light text-white rounded-xl flex items-center justify-between transition-colors text-sm font-semibold"
            >
              <span>Tambah Data Nasabah</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/simulasi')}
              className="w-full px-4 py-3 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 text-stone-800 dark:text-stone-100 border border-stone-200/80 dark:border-white/10 rounded-xl flex items-center justify-between transition-colors text-sm font-medium"
            >
              <span>Simulasi Kredit</span>
              <ArrowUpRight className="w-4 h-4 text-stone-400" />
            </button>
            <button
              onClick={() => navigate('/nasabah')}
              className="w-full px-4 py-3 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 text-stone-800 dark:text-stone-100 border border-stone-200/80 dark:border-white/10 rounded-xl flex items-center justify-between transition-colors text-sm font-medium"
            >
              <span>Daftar Nasabah</span>
              <ArrowUpRight className="w-4 h-4 text-stone-400" />
            </button>
            <button
              onClick={() => navigate('/angsuran')}
              className="w-full px-4 py-3 bg-stone-50 dark:bg-white/5 hover:bg-stone-100 dark:hover:bg-white/10 text-stone-800 dark:text-stone-100 border border-stone-200/80 dark:border-white/10 rounded-xl flex items-center justify-between transition-colors text-sm font-medium"
            >
              <span>Log Angsuran</span>
              <ArrowUpRight className="w-4 h-4 text-stone-400" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
