import { useState, useEffect } from 'react';
import { User } from '@/types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    try {
      const token = localStorage.getItem('token');
      const expiresAt = localStorage.getItem('expiresAt');
      const savedUser = localStorage.getItem('user');

      // ตรวจสอบว่ามี token และยังไม่หมดอายุ
      if (token && expiresAt && savedUser) {
        const now = new Date().getTime();
        const expiry = parseInt(expiresAt);

        if (now < expiry) {
          // Token ยังไม่หมดอายุ
          setUser(JSON.parse(savedUser));
        } else {
          // Token หมดอายุแล้ว
          console.log('Token expired');
          clearAuth();
        }
      } else {
        clearAuth();
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      clearAuth();
    } finally {
      setLoading(false);
    }
  };

  const clearAuth = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('expiresAt');
  };

  const logout = () => {
    clearAuth();
  };

  return { user, loading, logout, checkAuth };
}
