'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, AlertCircle, Ticket, User, UserCog, Database, Loader2 } from 'lucide-react';
import { API_URL } from '@/config';

const API = API_URL;

export default function LoginPage() {
  const router = useRouter();
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });

      if (res.ok) {
        const data = await res.json();
        
        // เก็บ JWT token และ user data
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        // คำนวณเวลาหมดอายุ (3 ชม. จากนี้)
        const expiresAt = new Date().getTime() + (data.expiresIn * 1000);
        localStorage.setItem('expiresAt', expiresAt.toString());
        
        router.push('/dashboard');
      } else {
        const error = await res.json();
        setError(error.error || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      }
    } catch (error) {
      setError('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    } finally {
      setLoading(false);
    }
  };

  const seedData = async () => {
    try {
      const res = await fetch(`${API}/seed`, { method: 'POST' });
      const data = await res.json();
      alert('สร้างข้อมูลทดสอบเรียบร้อย\n\n' + JSON.stringify(data.users || data.message, null, 2));
    } catch (error) {
      alert('เกิดข้อผิดพลาด');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-600 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute w-96 h-96 bg-white rounded-full -top-48 -right-48 animate-pulse"></div>
        <div className="absolute w-96 h-96 bg-white rounded-full -bottom-48 -left-48 animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute w-64 h-64 bg-white rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>
      
      <div className="max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden relative z-10 border border-white/20">
        {/* Header with Icon */}
        <div className="bg-gradient-to-r from-primary-500 to-secondary-500 p-8 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="relative z-10">
            <div className="inline-flex p-4 bg-white/20 rounded-2xl backdrop-blur-sm mb-4">
              <Ticket size={40} className="text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">ระบบแจ้งปัญหา</h1>
            <p className="text-white/90 text-sm">กรุณาเข้าสู่ระบบเพื่อดำเนินการต่อ</p>
          </div>
        </div>
        
        {/* Error Message */}
        {error && (
          <div className="mx-8 mt-6 flex items-center gap-3 px-4 py-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl shadow-sm animate-shake">
            <div className="flex-shrink-0 w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle size={18} className="text-red-600" />
            </div>
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}
        
        {/* Form */}
        <form onSubmit={handleLogin} className="p-8 space-y-5">
          {/* Email Input */}
          <div className="relative group">
            <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors pointer-events-none" />
            <input
              type="email"
              placeholder="อีเมล"
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:bg-white focus:ring-4 focus:ring-primary-100 transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              required
              disabled={loading}
            />
          </div>
          
          {/* Password Input */}
          <div className="relative group">
            <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors pointer-events-none" />
            <input
              type="password"
              placeholder="รหัสผ่าน"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:bg-white focus:ring-4 focus:ring-primary-100 transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              required
              disabled={loading}
            />
          </div>
          
          {/* Submit Button */}
          <button
            type="submit"
            className="w-full mt-6 py-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white font-bold rounded-xl shadow-lg hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>กำลังเข้าสู่ระบบ...</span>
              </>
            ) : (
              <span>เข้าสู่ระบบ</span>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="px-8 flex items-center gap-4 text-sm text-gray-500 my-6">
          <div className="flex-1 border-t-2 border-gray-200"></div>
          <span className="font-medium">ข้อมูลทดสอบ</span>
          <div className="flex-1 border-t-2 border-gray-200"></div>
        </div>

        {/* Demo Info */}
        <div className="px-8 pb-8">
          <p className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Database size={18} className="text-primary-500" />
            บัญชีสำหรับทดสอบ
          </p>
          
          {/* Demo Accounts */}
          <div className="space-y-3 mb-5">
            <button
              onClick={() => setLoginForm({ email: 'user@tracker.com', password: 'user123' })}
              className="w-full flex items-start gap-3 p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl border-2 border-blue-200 hover:border-blue-400 hover:shadow-lg transition-all group"
            >
              <div className="flex-shrink-0 w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <User size={20} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-gray-900">ผู้ใช้งาน</p>
                <p className="text-xs text-gray-600 mt-1">
                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-200">user@tracker.com</span>
                  <span className="mx-1 text-gray-400">/</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-200">user123</span>
                </p>
              </div>
            </button>
            
            <button
              onClick={() => setLoginForm({ email: 'admin@tracker.com', password: 'admin123' })}
              className="w-full flex items-start gap-3 p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl border-2 border-purple-200 hover:border-purple-400 hover:shadow-lg transition-all group"
            >
              <div className="flex-shrink-0 w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <UserCog size={20} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-gray-900">ผู้ดูแลระบบ</p>
                <p className="text-xs text-gray-600 mt-1">
                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-purple-200">admin@tracker.com</span>
                  <span className="mx-1 text-gray-400">/</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-purple-200">admin123</span>
                </p>
              </div>
            </button>
          </div>
          
          {/* Seed Button */}
          <button
            onClick={seedData}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold rounded-xl shadow-md hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Database size={20} />
            <span>สร้างข้อมูลทดสอบ</span>
          </button>
        </div>
      
      </div>
    </div>
  );
}
