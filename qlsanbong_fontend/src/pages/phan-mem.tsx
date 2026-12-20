import React from 'react';
import { usePhanMemPage } from '../hooks/pages/usePhanMemPage';
import PhanMemContent from '../components/pages/phan-mem/PhanMemContent';

export default function PhanMemPage() {
  const ctx = usePhanMemPage();
  const { isDarkMode } = ctx;

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <PhanMemContent ctx={ctx} />
    </div>
  );
}
