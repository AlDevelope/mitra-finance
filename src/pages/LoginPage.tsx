import React, { useState } from 'react';
import { auth, db } from '../lib/firebase';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  getAdditionalUserInfo
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useNavigate, Link } from 'react-router-dom';
import { Building2, Lock, Mail, Eye, EyeOff, Chrome, ArrowRight } from 'lucide-react';
import { Role } from '../types';
import { useAuth } from '../context/AuthContext';

const LoginPage: React.FC = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!authLoading && user && profile?.role === Role.ADMIN) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, profile, authLoading, navigate]);

  const handleLoginSuccess = async (user: any) => {
    const profileSnap = await getDoc(doc(db, 'profiles', user.uid));
    if (!profileSnap.exists()) {
      await setDoc(doc(db, 'profiles', user.uid), {
        full_name: user.displayName || 'Mitra Finance 99',
        role: Role.ADMIN,
        created_at: new Date().toISOString()
      });
    }

    navigate('/dashboard');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        await handleLoginSuccess(userCredential.user);
        return;
      } catch (err: any) {
        if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
          if (!auth.currentUser) {
            await signInAnonymously(auth);
          }

          const { collection, getDocs, query, where } = await import('firebase/firestore');
          const profQuery = query(collection(db, 'profiles'), where('email', '==', email), where('password', '==', password));
          const profSnap = await getDocs(profQuery);

          if (!profSnap.empty) {
            const profData = profSnap.docs[0].data();

            if (profData.role === Role.CUSTOMER && profData.nasabah_id) {
              const user = auth.currentUser;
              if (user) {
                const { setDoc, doc } = await import('firebase/firestore');
                await setDoc(doc(db, 'profiles', user.uid), {
                  ...profData,
                  is_session_linked: true
                });
              }
              navigate(`/portal/${profData.nasabah_id}`);
            } else {
              navigate('/dashboard');
            }
            return;
          } else {
            await auth.signOut();
          }
        }
        throw err;
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError('Metode login ini saat ini tidak diizinkan. Silakan hubungi administrator.');
      } else if (err.code === 'auth/user-not-found' || err.message?.includes('user-not-found')) {
        setError('Akun tidak ditemukan. Periksa kembali email yang Anda masukkan.');
      } else if (err.code === 'auth/wrong-password' || err.message?.includes('wrong-password')) {
        setError('Password salah. Periksa kembali email dan password Anda.');
      } else {
        setError('Gagal masuk. Silakan coba lagi atau hubungi IT support.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      const additionalInfo = getAdditionalUserInfo(result);
      if (additionalInfo?.isNewUser) {
        await result.user.delete();
        throw new Error('UNREGISTERED_ACCOUNT');
      }

      await handleLoginSuccess(result.user);
    } catch (err: any) {
      console.error(err);
      if (err.message === 'UNREGISTERED_ACCOUNT') {
        setError('Akun Anda belum terdaftar di sistem. Harap hubungi administrator.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Login dibatalkan.');
      } else if (err.code === 'auth/popup-blocked') {
        setError('Popup diblokir oleh browser. Harap izinkan popup untuk masuk dengan Google.');
      } else if (err.message && err.message.includes('auth/configuration-not-found')) {
        setError('Login Google belum diaktifkan di Firebase Console.');
      } else {
        setError(`Gagal masuk dengan Google: ${err.message || 'Error tidak diketahui'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-5 bg-[#F7F6F2] dark:bg-[#111315] text-stone-900 dark:text-stone-100">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo.png"
            alt="Logo Mitra Finance 99"
            className="w-14 h-14 object-contain rounded-xl mb-4"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).parentElement?.querySelector('.login-logo-placeholder')?.classList.remove('hidden');
            }}
          />
          <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center mb-4 login-logo-placeholder hidden">
            <Building2 className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
            Mitra Finance 99
          </h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
            Berkembang, Bertumbuh, Berinovasi
          </p>
        </div>

        <div className="glass rounded-2xl p-6 sm:p-7 space-y-5">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white dark:bg-[#20242A] text-stone-700 dark:text-stone-100 py-2.5 px-4 rounded-xl text-sm font-semibold border border-stone-200 dark:border-white/10 flex items-center justify-center gap-2.5 hover:bg-stone-50 dark:hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            <Chrome className="w-4 h-4 text-primary" />
            Masuk dengan Google
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-stone-200 dark:bg-white/10" />
            <span className="text-[11px] font-medium text-stone-400 uppercase tracking-wider">atau email</span>
            <div className="flex-1 h-px bg-stone-200 dark:bg-white/10" />
          </div>

          <form className="space-y-4" onSubmit={handleLogin}>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
                <input
                  type="email"
                  required
                  placeholder="admin@mitrafinance99.com"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-stone-50/70 dark:bg-[#20242A] border border-stone-200 dark:border-white/10 rounded-xl focus:border-primary focus:bg-white dark:focus:bg-[#20242A] transition-colors outline-none text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-stone-50/70 dark:bg-[#20242A] border border-stone-200 dark:border-white/10 rounded-xl focus:border-primary focus:bg-white dark:focus:bg-[#20242A] transition-colors outline-none text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-danger text-xs font-medium px-3.5 py-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200/70 dark:border-red-500/20 rounded-xl leading-relaxed">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary-light text-white py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? 'Menghubungkan...' : 'Masuk ke Sistem'}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-primary dark:hover:text-emerald-400 transition-colors"
          >
            Tentang Mitra Finance 99
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
