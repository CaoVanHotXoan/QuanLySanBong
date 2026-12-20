import React from 'react';
import { useHomePage } from '../hooks/pages/useHomePage';
import HomeHeaderAndHero from '../components/pages/home/HomeHeaderAndHero';
import HomeCourtScheduleModal from '../components/pages/home/HomeCourtScheduleModal';
import HomeMultiBookingModal from '../components/pages/home/HomeMultiBookingModal';
import HomeBookingAndVoucherModals from '../components/pages/home/HomeBookingAndVoucherModals';

export default function HomePage() {
  const ctx = useHomePage();
  const { isDarkMode } = ctx;

  return (
    <div suppressHydrationWarning className={`min-h-screen transition-colors duration-300 font-sans selection:bg-emerald-500 selection:text-white ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}>
      <HomeHeaderAndHero ctx={ctx} />
      <HomeCourtScheduleModal ctx={ctx} />
      <HomeMultiBookingModal ctx={ctx} />
      <HomeBookingAndVoucherModals ctx={ctx} />
    </div>
  );
}
