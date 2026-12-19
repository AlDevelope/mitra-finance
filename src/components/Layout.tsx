import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { Navigate, Outlet, NavLink, useLocation } from 'react-router-dom';
import { Role } from '../types';
import { Menu, X, LayoutDashboard, Users, Wallet, Home, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useSettings } from '../hooks/useSettings';

export const Layout: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const { settings } = useSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [showNavbar, setShowNavbar] = useState(true);
  const scrollPosRef = React.useRef(0);
  const mainRef = React.useRef<HTMLElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (mainRef.current) {
        const scrollTop = mainRef.current.scrollTop;
        const lastScrollTop = scrollPosRef.current;
        const scrollDelta = scrollTop - lastScrollTop;

        setScrolled(scrollTop > 12);

        if (Math.abs(scrollDelta) > 10) {
          if (scrollTop > lastScrollTop && scrollTop > 150) {
            setShowNavbar(false);
          } else {
            setShowNavbar(true);
          }
          scrollPosRef.current = scrollTop;
        }
      }
    };
    const main = mainRef.current;
    main?.addEventListener('scroll', handleScroll, { passive: true });
    return () => main?.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowNavbar(true);
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#F7F6F2] dark:bg-[#111315]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile?.role !== Role.ADMIN) {
    return <Navigate to="/login" replace />;
  }

  const toggleMobileMenu = () => setMobileMenuOpen(!mobileMenuOpen);

  return (
    <div className="flex h-screen bg-[#F7F6F2] dark:bg-[#111315] overflow-hidden transition-colors duration-200">
      {/* Desktop Sidebar */}
      <div className="hidden xl:block">
        <Sidebar onClose={() => {}} />
      </div>

      {/* Mobile/Tablet Drawer */}
      <div
        className={`fixed inset-0 z-50 xl:hidden transition-opacity duration-200 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-stone-950/40" onClick={toggleMobileMenu} />
        <div
          className={`absolute left-0 top-0 bottom-0 w-64 bg-[#F1EFEA] dark:bg-[#16181C] transition-transform duration-200 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar onClose={toggleMobileMenu} />
          <button
            onClick={toggleMobileMenu}
            aria-label="Tutup menu"
            className="absolute top-4 -right-12 w-10 h-10 bg-white dark:bg-[#1A1D21] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 rounded-lg flex items-center justify-center shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <main ref={mainRef} className="flex-1 xl:ml-64 overflow-y-auto relative h-screen custom-scrollbar">
        {/* Mobile Header */}
        <div
          className={cn(
            "xl:hidden sticky top-0 z-30 transition-colors duration-150 px-4 py-3 flex items-center justify-between bg-[#F7F6F2]/95 dark:bg-[#111315]/95",
            scrolled ? "border-b border-stone-200 dark:border-white/10" : "border-b border-transparent"
          )}
        >
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-8 h-8 object-contain rounded-lg"
              onError={(e) => {
                (e.target as HTMLImageElement).src = settings?.logo_url || '';
                if (!settings?.logo_url) {
                  (e.target as HTMLImageElement).style.display = 'none';
                  (e.target as HTMLImageElement).parentElement?.querySelector('.logo-fallback')?.classList.remove('hidden');
                }
              }}
            />
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center logo-fallback hidden">
              <Building2 className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-stone-900 dark:text-white leading-tight text-sm">
                Mitra Finance 99
              </span>
              <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400">
                Sistem Keuangan
              </span>
            </div>
          </div>
          <button
            onClick={toggleMobileMenu}
            aria-label="Buka menu navigasi"
            className="w-11 h-11 bg-white dark:bg-[#1A1D21] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200 rounded-lg flex items-center justify-center hover:bg-stone-50 dark:hover:bg-white/5 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-5 md:px-8 md:py-8 pb-24 xl:pb-10">
          <Outlet />
        </div>

        {/* Mobile Bottom Bar */}
        <AnimatePresence>
          {showNavbar && (
            <motion.nav
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#16181C] border-t border-stone-200 dark:border-white/10 px-2 py-1.5 grid grid-cols-4 gap-1"
            >
              {[
                { icon: LayoutDashboard, label: 'Ringkasan', path: '/dashboard' },
                { icon: Users, label: 'Nasabah', path: '/nasabah' },
                { icon: Wallet, label: 'Keuangan', path: '/keuangan' },
                { icon: Home, label: 'Kosanku', path: '/kosanku' },
              ].map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors",
                      isActive
                        ? "text-primary dark:text-emerald-400 bg-primary/8 dark:bg-emerald-500/10 font-semibold"
                        : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white"
                    )
                  }
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
