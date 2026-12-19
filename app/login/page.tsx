'use client';

import React, { Suspense } from 'react';
import LoginForm from './LoginForm';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <Suspense fallback={<div className="text-slate-400 text-sm">Loading authentication...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

