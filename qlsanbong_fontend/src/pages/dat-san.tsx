import React from 'react';
import { useDatSanPage } from '../hooks/pages/useDatSanPage';
import DatSanMainView from '../components/pages/dat-san/DatSanMainView';
import DatSanCartAndModals from '../components/pages/dat-san/DatSanCartAndModals';

export default function DatSanPage() {
  const ctx = useDatSanPage();
  const { isDarkMode } = ctx;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <DatSanMainView ctx={ctx} />
      <DatSanCartAndModals ctx={ctx} />
    </div>
  );
}
