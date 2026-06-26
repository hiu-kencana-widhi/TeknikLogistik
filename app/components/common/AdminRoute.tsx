import React from 'react';
import { Navigate, Outlet } from 'react-router';
import useAuth from '../../hooks/useAuth';

export default function AdminRoute() {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cream">
        <div className="w-12 h-12 border-4 border-mint-green border-t-sage-green rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-medium text-forest-green font-mono">Memverifikasi hak akses...</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user && user.role !== 'pengurus' && user.role !== 'admin' && user.role !== 'dosen') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
