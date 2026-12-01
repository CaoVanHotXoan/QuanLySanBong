import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, ShieldCheck, ArrowRight, MessageCircle, Globe } from 'lucide-react';
import { useAppTheme } from '@/hooks/useAppTheme';
import { contentService, AboutUsData } from '@/services/contentService';

// Logo hình con chim (Đại học Lạc Hồng) đồng bộ toàn bộ trang web
const BirdBrandLogo = ({ className = "w-7 h-7" }: { className?: string }) => (
  <img
    src="/logo-bird-transparent.png"
    alt="Logo Sport247"
    className={`${className} object-contain`}
  />
);

const getSportEmoji = (tenLoai: string) => {
  const lower = (tenLoai || '').toLowerCase();
  if (lower.includes('cầu lông')) return '🏸';
  if (lower.includes('pickleball')) return '🏓';
  if (lower.includes('quần vợt') || lower.includes('tennis')) return '🎾';
  if (lower.includes('bóng rổ')) return '🏀';
  if (lower.includes('bóng chuyền')) return '🏐';
  if (lower.includes('bóng bàn')) return '🏓';
  return '⚽';
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function Footer() {
  const { isDarkMode } = useAppTheme(true);
  const [aboutData, setAboutData] = useState<AboutUsData | null>(null);
  const [loaiSanList, setLoaiSanList] = useState<any[]>([]);
  const [topTinhList, setTopTinhList] = useState<any[]>([]);
  const [thongKe, setThongKe] = useState<{ tong_co_so: number; tong_tinh_thanh: number; tong_doi_tac: number }>({
    tong_co_so: 338,
    tong_tinh_thanh: 63,
    tong_doi_tac: 4
  });

  useEffect(() => {
    let isMounted = true;

    // Gọi Stored Procedure tổng hợp sp_LayDuLieuFooter qua API
    fetch(`${API_BASE_URL}/co-so/footer`)
      .then((r) => r.json())
      .then((res) => {
        if (!isMounted || !res?.success || !res.data) return;
        if (res.data.about) setAboutData(res.data.about);
        if (Array.isArray(res.data.loai_san)) setLoaiSanList(res.data.loai_san);
        if (Array.isArray(res.data.top_tinh_thanh)) setTopTinhList(res.data.top_tinh_thanh);
        if (res.data.thong_ke) setThongKe(res.data.thong_ke);
      })
      .catch(() => {
        // Fallback nếu backend chưa phản hồi kịp
        contentService.getAboutUs()
          .then((r) => {
            if (isMounted && r?.success && r.data) setAboutData(r.data);
          })
          .catch(() => {});
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const gioiThieu = aboutData?.gioi_thieu_ngan
    ? aboutData.gioi_thieu_ngan
    : `Nền tảng công nghệ quản lý và đặt sân thể thao trực tuyến. Tự động hóa lịch đặt, kiểm soát doanh thu và kết nối người chơi với ${thongKe.tong_co_so || 338} sân thể thao tại ${thongKe.tong_tinh_thanh || 63} tỉnh thành toàn quốc.`;
  const hotline = aboutData?.hotline || '0816344504';
  const email = aboutData?.email || 'sinhvienxoan@gmail.com';
  const diaChi = aboutData?.dia_chi || 'Số 10 Huỳnh Văn Nghệ, P. Bửu Long, TP. Biên Hòa, Đồng Nai';
  const linkFacebook = aboutData?.link_facebook || '';
  const linkZalo = aboutData?.link_zalo || '';

  return (
    <footer
      id="chinh-sach-lien-he"
      className={`relative overflow-hidden border-t pt-12 pb-8 transition-colors duration-300 ${
        isDarkMode
          ? 'bg-[#070e1c] border-slate-800/90 text-slate-200'
          : 'bg-slate-50 border-slate-200 text-slate-800'
      }`}
    >
      {/* Nền ảnh sân vận động mờ tạo chiều sâu giống thiết kế mẫu */}
      {isDarkMode && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.09] bg-cover bg-center"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1600&q=60')"
          }}
        />
      )}
      <div
        className={`pointer-events-none absolute inset-0 ${
          isDarkMode
            ? 'bg-gradient-to-b from-[#070e1c]/95 via-[#070e1c]/85 to-[#050914]'
            : 'bg-gradient-to-b from-slate-50/90 to-white/95'
        }`}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            PHẦN 1: BỐ CỤC 4 CỘT CHUẨN MẪU SANBONG.VN
           ============================================================ */}
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-7 pb-10 border-b ${
          isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
        }`}>
          {/* CỘT 1: LOGO, GIỚI THIỆU, 3 THẺ LIÊN HỆ & KÊNH TRUYỀN THÔNG */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm p-1 transition-transform group-hover:scale-105 ${
                isDarkMode ? 'bg-white/95 border border-slate-700' : 'bg-white border border-slate-200'
              }`}>
                <BirdBrandLogo className="w-full h-full" />
              </div>
              <div className="flex items-baseline gap-0.5">
                <span className={`text-xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  Sport
                </span>
                <span className="text-xl font-black text-emerald-400">247</span>
              </div>
            </Link>

            <p className={`text-xs sm:text-[13px] leading-relaxed ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}>
              {gioiThieu}
            </p>

            {/* 3 Thẻ Pill Liên Hệ bo góc tối giản */}
            <div className="space-y-2.5 pt-1">
              <a
                href={`tel:${hotline}`}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all group ${
                  isDarkMode
                    ? 'bg-slate-900/75 border-slate-800/90 hover:border-emerald-500/40'
                    : 'bg-white border-slate-200 hover:border-emerald-400 shadow-xs'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}>
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <div className="text-xs leading-tight">
                  <span className="font-extrabold text-emerald-400 font-mono text-[13px] group-hover:underline">
                    {hotline}
                  </span>{' '}
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                    (Hỗ trợ 24/7 mỗi ngày)
                  </span>
                </div>
              </a>

              <a
                href={`mailto:${email}`}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all group ${
                  isDarkMode
                    ? 'bg-slate-900/75 border-slate-800/90 hover:border-emerald-500/40'
                    : 'bg-white border-slate-200 hover:border-emerald-400 shadow-xs'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}>
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <span className={`text-xs font-medium truncate group-hover:text-emerald-400 transition-colors ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-800'
                }`}>
                  {email}
                </span>
              </a>

              <div
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${
                  isDarkMode
                    ? 'bg-slate-900/75 border-slate-800/90'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                  isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}>
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <span className={`text-xs leading-snug line-clamp-2 ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  {diaChi}
                </span>
              </div>
            </div>

            {/* Kênh truyền thông (chỉ hiển thị các kênh thực tế dự án hỗ trợ) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Kênh liên hệ:
              </span>
              <a
                href={linkFacebook || '/lien-he'}
                target={linkFacebook ? '_blank' : undefined}
                rel={linkFacebook ? 'noreferrer' : undefined}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1877f2]/20 hover:bg-[#1877f2]/30 border border-[#1877f2]/40 text-[#60a5fa] text-[11px] font-bold transition-all"
              >
                <Globe className="w-3 h-3" /> Fanpage
              </a>
              <a
                href={linkZalo || '/lien-he'}
                target={linkZalo ? '_blank' : undefined}
                rel={linkZalo ? 'noreferrer' : undefined}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-400 text-[11px] font-bold transition-all"
              >
                <MessageCircle className="w-3 h-3" /> Zalo Hỗ Trợ
              </a>
            </div>
          </div>

          {/* CỘT 2: DÀNH CHO NGƯỜI CHƠI */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className={`text-xs font-black uppercase tracking-wider border-l-2 border-emerald-500 pl-2.5 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              Dành Cho Người Chơi
            </h3>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/ban-do" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Tìm sân gần nhất</span>
                </Link>
              </li>
              <li>
                <Link href="/ban-do" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Bản đồ sân toàn quốc</span>
                </Link>
              </li>
              <li>
                <Link href="/#ma-tran-lich-san" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Đặt sân trực tuyến</span>
                </Link>
              </li>
              <li>
                <Link href="/ban-do?sport=Pickleball" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Sân Pickleball</span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black leading-none">HOT</span>
                </Link>
              </li>
              <li>
                <Link href="/tin-tuc" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Cẩm nang &amp; Tin tức</span>
                </Link>
              </li>
              <li>
                <Link href="/about-us" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Giới thiệu Sport247</span>
                </Link>
              </li>
              <li>
                <Link href="/lien-he" className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Trung tâm trợ giúp 24/7</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* CỘT 3: HỆ THỐNG SÂN & QUẢN LÝ (DỮ LIỆU THẬT TỪ LOAI_SAN) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className={`text-xs font-black uppercase tracking-wider border-l-2 border-emerald-500 pl-2.5 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              Phần Mềm Quản Lý Sân
            </h3>
            <ul className="space-y-2 text-xs">
              {(loaiSanList.length > 0
                ? loaiSanList
                : [
                    { id: 1, ten_loai: 'Bóng Đá' },
                    { id: 2, ten_loai: 'Quần Vợt' },
                    { id: 3, ten_loai: 'Cầu Lông' },
                    { id: 4, ten_loai: 'Bóng Rổ' },
                    { id: 5, ten_loai: 'Bóng Bàn' },
                    { id: 6, ten_loai: 'Pickleball' },
                    { id: 7, ten_loai: 'Bóng Chuyền' }
                  ]
              ).map((ls) => (
                <li key={ls.id}>
                  <Link
                    href={`/ban-do?sport=${encodeURIComponent(ls.ten_loai)}`}
                    className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors"
                  >
                    <span className="text-sm leading-none">{getSportEmoji(ls.ten_loai)}</span>
                    <span>Quản lý sân {ls.ten_loai}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                href="/management-system"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-black transition-all shadow-sm"
              >
                <span>Mở hệ thống quản lý POS</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* CỘT 4: KHU VỰC HÀNG ĐẦU (TOP 10 TỈNH TỪ SQL SERVER) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className={`text-xs font-black uppercase tracking-wider border-l-2 border-emerald-500 pl-2.5 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              Khu Vực Hàng Đầu
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              {(topTinhList.length > 0
                ? topTinhList
                : [
                    { id: 6, ten_ngan: 'Đồng Nai' },
                    { id: 1, ten_ngan: 'Hà Nội' },
                    { id: 2, ten_ngan: 'TP.HCM' },
                    { id: 3, ten_ngan: 'Đà Nẵng' },
                    { id: 4, ten_ngan: 'Hải Phòng' },
                    { id: 5, ten_ngan: 'Cần Thơ' },
                    { id: 54, ten_ngan: 'Thái Bình' },
                    { id: 61, ten_ngan: 'Vĩnh Long' },
                    { id: 36, ten_ngan: 'Lâm Đồng' },
                    { id: 32, ten_ngan: 'Khánh Hòa' }
                  ]
              ).map((tinh) => (
                <Link
                  key={tinh.id}
                  href={`/ban-do?tinh=${encodeURIComponent(tinh.ten_ngan)}`}
                  className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors truncate"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate">{tinh.ten_ngan}</span>
                </Link>
              ))}
            </div>

            <div className="pt-2">
              <Link
                href="/ban-do"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <span>Xem danh sách tất cả {thongKe.tong_tinh_thanh || 63} tỉnh</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* ============================================================
            PHẦN 2: THANH BẢN QUYỀN & CHỨNG NHẬN DƯỚI CÙNG
           ============================================================ */}
        <div className={`pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs ${
          isDarkMode ? 'text-slate-400' : 'text-slate-600'
        }`}>
          <p className="text-center md:text-left">
            © 2026 <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Sport247</strong>. Bảo lưu mọi quyền. Nền tảng đặt sân thể thao trực tuyến 24/7.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-emerald-400 font-bold text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Bảo mật SSL 256-bit
            </span>
            <Link href="/about-us" className="hover:text-emerald-400 transition-colors font-semibold">
              Giới thiệu
            </Link>
            <Link href="/tin-tuc" className="hover:text-emerald-400 transition-colors font-semibold">
              Tin tức
            </Link>
            <Link href="/lien-he" className="hover:text-emerald-400 transition-colors font-semibold">
              Liên hệ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
