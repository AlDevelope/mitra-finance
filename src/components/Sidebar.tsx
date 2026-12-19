import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  Upload,
  Settings,
  LogOut,
  Bell,
  Home,
  History,
  Calculator,
  AlertTriangle,
  BarChart3,
  Percent,
  HandCoins,
  Camera
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../hooks/useSettings';

const menuGroups = [
  {
    title: 'Utama',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
      { icon: Users, label: 'Nasabah', path: '/nasabah' },
      { icon: AlertTriangle, label: 'Tagihan', path: '/tagihan' },
      { icon: BarChart3, label: 'Laporan', path: '/laporan' },
    ],
  },
  {
    title: 'Transaksi',
    items: [
      { icon: History, label: 'Angsuran', path: '/angsuran' },
      { icon: HandCoins, label: 'Bayar Sebagian', path: '/pembayaran-sebagian' },
      { icon: Percent, label: 'Denda', path: '/denda' },
      { icon: Calculator, label: 'Simulasi', path: '/simulasi' },
      { icon: Camera, label: 'Dokumen', path: '/dokumen' },
    ],
  },
  {
    title: 'Keuangan & Aset',
    items: [
      { icon: Wallet, label: 'Keuangan', path: '/keuangan' },
      { icon: Home, label: 'Kosanku', path: '/kosanku' },
    ],
  },
  {
    title: 'Sistem',
    items: [
      { icon: Bell, label: 'Pemberitahuan', path: '/notifications' },
      { icon: Upload, label: 'Import Excel', path: '/import' },
      { icon: Settings, label: 'Settings', path: '/settings' },
    ],
  },
];

interface SidebarProps {
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { profile } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login', { replace: true });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <aside className="w-64 h-screen glass-dark text-stone-800 dark:text-stone-100 flex flex-col fixed left-0 top-0 z-40">
      <div className="px-5 py-5 border-b border-stone-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Logo"
            className="w-9 h-9 object-contain rounded-lg"
            onError={(e) => {
              (e.target as HTMLImageElement).src = settings?.logo_url || '';
              if (!settings?.logo_url) {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).parentElement?.querySelector('.logo-placeholder')?.classList.remove('hidden');
              }
            }}
          />
          <div className="w-9 h-9 bg-primary text-white rounded-lg flex items-center justify-center font-bold text-xs logo-placeholder hidden shrink-0">
            MF
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-[15px] leading-tight text-stone-900 dark:text-white truncate">
              Mitra Finance 99
            </h1>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">
              {profile?.full_name || 'Sistem Keuangan'}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar">
        {menuGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 mb-1.5">
              {group.title}
            </p>
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-colors duration-150",
                    isActive
                      ? "bg-white dark:bg-white/10 text-primary dark:text-emerald-400 font-semibold border border-stone-200/90 dark:border-white/10 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
                      : "text-stone-600 dark:text-stone-400 font-medium hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/50 dark:hover:bg-white/5 border border-transparent"
                  )
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-stone-200/80 dark:border-white/10 shrink-0">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 text-[13.5px] text-stone-600 dark:text-stone-400 hover:text-danger dark:hover:text-red-400 hover:bg-red-50/80 dark:hover:bg-red-500/10 rounded-lg transition-colors font-medium"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );
};
