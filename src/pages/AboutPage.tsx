import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck, PieChart, Users, Clock } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const features = [
    {
      icon: Users,
      title: 'Manajemen Nasabah',
      description: 'Catat unit angsuran, riwayat pembayaran mingguan atau bulanan, dan pantau sisa cicilan secara terstruktur.',
    },
    {
      icon: PieChart,
      title: 'Ringkasan Keuangan',
      description: 'Pantau kas berjalan, total piutang nasabah, aset tanah, serta perhitungan keuntungan dalam satu tampilan.',
    },
    {
      icon: ShieldCheck,
      title: 'Penyimpanan Cloud',
      description: 'Data tersimpan aman dengan otentikasi akun dan mendukung ekspor cadangan Excel kapan saja.',
    },
    {
      icon: Clock,
      title: 'Pengingat & Simulasi',
      description: 'Hitung simulasi cicilan dengan cepat dan kirim pengingat tagihan langsung melalui WhatsApp.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F2] dark:bg-[#111315] text-stone-900 dark:text-stone-100 font-sans">
      <nav className="sticky top-0 z-40 bg-[#F7F6F2]/95 dark:bg-[#111315]/95 border-b border-stone-200 dark:border-white/10 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-primary dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Login
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-xs">
              MF
            </div>
            <span className="font-bold text-sm tracking-tight">Mitra Finance 99</span>
          </div>
        </div>
      </nav>

      <main className="py-14 md:py-20 px-6 max-w-5xl mx-auto space-y-20">
        {/* Hero */}
        <section className="max-w-2xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary dark:text-emerald-400">
            Mitra Finance 99
          </p>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.15] text-stone-900 dark:text-white">
            Pencatatan angsuran dan keuangan dalam satu sistem yang rapi.
          </h1>
          <p className="text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-[60ch]">
            Platform operasional untuk mengelola data nasabah, memantau sisa cicilan, menghitung simulasi pembiayaan, serta mencatat arus kas dan aset tanpa repot pembukuan manual.
          </p>
          <div className="pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-light text-white rounded-xl text-sm font-semibold transition-colors"
            >
              Masuk ke Sistem
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Overview Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-stone-200 dark:border-white/10 pt-14">
          <div className="lg:col-span-6">
            <img
              src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80"
              alt="Pembukuan Keuangan Mitra Finance 99"
              className="rounded-2xl object-cover aspect-[4/3] w-full border border-stone-200 dark:border-white/10"
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">
              Dirancang untuk pekerjaan harian.
            </h2>
            <p className="text-sm md:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              Pantau langsung daftar nasabah aktif, yang sudah lunas, hingga jatuh tempo pembayaran mingguan. Semua rumus kas, piutang, dan perhitungan aset terhubung otomatis.
            </p>
            <p className="text-sm md:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              Antarmuka dibuat ringkas agar tim dapat bekerja cepat baik di layar komputer maupun ponsel.
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="space-y-8 border-t border-stone-200 dark:border-white/10 pt-14">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
              Kemampuan Utama
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Alat inti yang mendukung operasional harian Mitra Finance 99.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature, idx) => (
              <div
                key={idx}
                className="glass p-6 rounded-2xl space-y-2.5"
              >
                <div className="flex items-center gap-2.5 text-primary dark:text-emerald-400">
                  <feature.icon className="w-5 h-5" />
                  <h3 className="text-base font-semibold text-stone-900 dark:text-white">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 dark:border-white/10 py-8 text-center text-stone-500 dark:text-stone-400 text-xs">
        <p>&copy; {new Date().getFullYear()} Mitra Finance 99. Seluruh hak cipta dilindungi.</p>
      </footer>
    </div>
  );
};

export default AboutPage;
