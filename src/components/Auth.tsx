import { auth, db } from '../firebase';
import React, { useState } from 'react';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { LogIn, School, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { UserProfile } from '../types';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'google' | 'email'>('google');
  const [isRegister, setIsRegister] = useState(false);
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error(err);
      setError('ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isRegister) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        
        // Update Firebase Auth Profile
        await updateProfile(firebaseUser, { displayName });

        // Create Firestore Profile immediately to avoid race condition in App.tsx
        const isDefaultAdmin = email === 'nanthawudnoi@gmail.com';
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: email,
          displayName: displayName,
          photoURL: '',
          role: isDefaultAdmin ? 'admin' : 'staff',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('อีเมลนี้ถูกใช้งานแล้ว');
      } else if (err.code === 'auth/weak-password') {
        setError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('ระบบยังไม่ได้เปิดใช้งานการเข้าสู่ระบบด้วยอีเมล กรุณาติดต่อผู้ดูแลระบบ');
      } else {
        setError('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="max-w-md w-full bg-white rounded-[32px] p-8 md:p-10 shadow-xl shadow-black/5 border-t-8 border-ovec-red transition-all duration-500">
        <div className="w-20 h-20 bg-ovec-red rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-ovec-red/20">
          <School className="w-10 h-10 text-ovec-gold-light" />
        </div>
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-slate-900 mb-1">
            ระบบจองห้องประชุม
          </h1>
          <p className="text-ovec-red font-serif font-medium">
            วิทยาลัยเทคนิคตรัง
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-8">
          <button
            onClick={() => setMode('google')}
            className={cn(
              "flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all",
              mode === 'google' ? "bg-white text-ovec-red shadow-sm" : "text-slate-400"
            )}
          >
            Google Login
          </button>
          <button
            onClick={() => setMode('email')}
            className={cn(
              "flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all",
              mode === 'email' ? "bg-white text-ovec-red shadow-sm" : "text-slate-400"
            )}
          >
            Email & Password
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-2xl border border-red-100 flex items-center gap-3">
            <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse shrink-0" />
            {error}
          </div>
        )}

        {mode === 'google' ? (
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-ovec-red hover:bg-red-900 text-white py-4 px-6 rounded-full transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-ovec-red/20"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <LogIn className="w-5 h-5" />
            )}
            เข้าสู่ระบบด้วย Google
          </button>
        ) : (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {isRegister && (
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="ชื่อ-นามสกุล"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
                />
              </div>
            )}
            
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                placeholder="อีเมล (ชื่อผู้ใช้งาน)"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="password"
                placeholder="รหัสผ่าน"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-ovec-red/20 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-ovec-red hover:bg-red-900 text-white py-4 px-6 rounded-full transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-ovec-red/20"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5" />
              )}
              {isRegister ? 'ลงทะเบียน' : 'เข้าสู่ระบบ'}
            </button>

            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="w-full text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-ovec-red transition-colors"
            >
              {isRegister ? 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ' : 'ยังไม่มีบัญชี? ลงทะเบียนใหม่'}
            </button>
          </form>
        )}
        
        <p className="mt-8 text-[10px] text-gray-400 uppercase tracking-[0.2em] text-center">
          Trang Technical College
        </p>
      </div>
    </div>
  );
}
