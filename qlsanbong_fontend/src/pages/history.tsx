import React from 'react';
import Head from 'next/head';
import { useHistoryPage } from '../hooks/pages/useHistoryPage';
import HistoryMainContent from '../components/pages/history/HistoryMainContent';
import HistoryOrderModals from '../components/pages/history/HistoryOrderModals';
import HistoryExchangeModals from '../components/pages/history/HistoryExchangeModals';

export default function History() {
  const ctx = useHistoryPage();
  const { isDarkMode } = ctx;

  return (
    <>
      <Head>
        <title>Lịch Sử Đặt Sân | Sport247</title>
        <meta name="description" content="Xem chi tiết lịch sử đặt sân bóng và trạng thái thanh toán" />
      </Head>
      <div className={`min-h-screen transition-colors duration-300 py-4 sm:py-8 px-3 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500 selection:text-white relative ${
      isDarkMode ? 'bg-[#060e09] text-slate-100 dark' : 'bg-[#f4f7f5] text-slate-900'
    }`}>
      <HistoryMainContent ctx={ctx} />
      <HistoryOrderModals ctx={ctx} />
      <HistoryExchangeModals ctx={ctx} />
    </div>
    </>
  );
}
