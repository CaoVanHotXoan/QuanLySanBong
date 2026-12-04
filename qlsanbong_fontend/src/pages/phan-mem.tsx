"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  LayoutDashboard,
  BarChart3,
  MonitorSmartphone,
  Ticket,
  QrCode,
  ShieldCheck,
  Clock,
  MapPin,
  ArrowRight,
  Crown,
  Zap,
  Layers,
  Users,
  PhoneCall,
  Building2,
  Search,
  X,
  ChevronDown,
  Lock,
  KeyRound,
  AlertCircle,
  Gift
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface GoiDichVuItem {
  id: number;
  ma_goi: string;
  ten_goi: string;
  mo_ta_ngan?: string;
  gia_thang: number;
  so_san_toi_da: number | null;
  co_dashboard_chu_san: boolean | number;
  co_bao_cao_doanh_thu: boolean | number;
  co_man_hinh_quay_pos: boolean | number;
  co_voucher: boolean | number;
  tinh_nang_list?: string[];
  noi_bat?: boolean | number;
}

const DEFAULT_PACKAGES: GoiDichVuItem[] = [
  {
    id: 1,
    ma_goi: 'GOI_1_CO_BAN',
    ten_goi: 'Gói 1 - Cơ Bản',
    mo_ta_ngan: 'Phù hợp cho chủ sân quy mô nhỏ từ 1 đến 2 sân cần quản lý lịch và theo dõi doanh thu.',
    gia_thang: 199000,
    so_san_toi_da: 2,
    co_dashboard_chu_san: 1,
    co_bao_cao_doanh_thu: 1,
    co_man_hinh_quay_pos: 0,
    co_voucher: 0,
    tinh_nang_list: [
      'Dashboard Chủ Sân riêng biệt',
      'Quản lý tối đa 1 đến 2 sân con',
      'Báo cáo doanh thu theo ngày / tuần / tháng',
      'Nhận đặt sân Online & thanh toán VietQR tự động',
      'Hiển thị trên Bản đồ 63 tỉnh Sport247'
    ],
    noi_bat: 0
  },
  {
    id: 2,
    ma_goi: 'GOI_2_TIEU_CHUAN',
    ten_goi: 'Gói 2 - Tiêu Chuẩn',
    mo_ta_ngan: 'Lựa chọn tối ưu cho cụm sân 1 đến 6 sân kết hợp vận hành nhân viên tại quầy POS.',
    gia_thang: 399000,
    so_san_toi_da: 6,
    co_dashboard_chu_san: 1,
    co_bao_cao_doanh_thu: 1,
    co_man_hinh_quay_pos: 1,
    co_voucher: 0,
    tinh_nang_list: [
      'Dashboard Chủ Sân toàn diện',
      'Quản lý từ 1 đến 6 sân con',
      'Báo cáo doanh thu & đối soát thu hộ chi tiết',
      'Có Màn hình quầy POS cho nhân viên (Check-in, bán nước)',
      'Quản lý nhân viên ca trực & kho dịch vụ'
    ],
    noi_bat: 1
  },
  {
    id: 3,
    ma_goi: 'GOI_3_TOAN_DIEN',
    ten_goi: 'Gói 3 - Toàn Diện',
    mo_ta_ngan: 'Giải pháp cao cấp không giới hạn số sân, đầy đủ quầy POS và công cụ Voucher giữ chân khách.',
    gia_thang: 699000,
    so_san_toi_da: null,
    co_dashboard_chu_san: 1,
    co_bao_cao_doanh_thu: 1,
    co_man_hinh_quay_pos: 1,
    co_voucher: 1,
    tinh_nang_list: [
      'Dashboard Chủ Sân & hỗ trợ đa cơ sở',
      'Quản lý KHÔNG GIỚI HẠN số lượng sân',
      'Báo cáo doanh thu chuyên sâu & hợp đồng lịch cố định',
      'Có Màn hình quầy POS cho nhân viên',
      'Thêm tính năng Voucher & mã khuyến mãi riêng theo cơ sở'
    ],
    noi_bat: 0
  }
];

export default function PhanMemPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);
  const [packages, setPackages] = useState<GoiDichVuItem[]>(DEFAULT_PACKAGES);

  // State đăng ký dùng thử 30 ngày Gói 2 cho Chủ sân
  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [selectedCoSo, setSelectedCoSo] = useState<any>(null);
  const [unlinkedList, setUnlinkedList] = useState<any[]>([]);
  const [facilitySearch, setFacilitySearch] = useState<string>('');
  const [isFacilityDropdownOpen, setIsFacilityDropdownOpen] = useState<boolean>(false);
  const facilityPickerRef = useRef<HTMLDivElement>(null);
  const trialSectionRef = useRef<HTMLElement>(null);
  const [selectedGoiCode, setSelectedGoiCode] = useState<string>('GOI_2_TIEU_CHUAN');
  const [form, setForm] = useState({
    ma_co_so: '',
    ho_ten: '',
    so_dien_thoai: '',
    email: '',
    ghi_chu_xac_minh: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/goi-dich-vu`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setPackages(json.data);
        }
      })
      .catch(() => {});
  }, []);

  // Đồng bộ tài khoản đang đăng nhập
  useEffect(() => {
    const syncAuth = async () => {
      try {
        const raw = localStorage.getItem('auth_user');
        const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
        setAuthToken(token);
        if (raw && token) {
          let u = JSON.parse(raw);
          try {
            const meRes = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const meJson = await meRes.json();
            if (meJson?.success && meJson?.data) {
              u = { ...u, ...meJson.data };
              localStorage.setItem('auth_user', JSON.stringify(u));
            }
          } catch (_e) {}
          setLoggedInUser(u);
          setForm((prev) => ({
            ...prev,
            ho_ten: prev.ho_ten || u.ho_ten || '',
            so_dien_thoai: prev.so_dien_thoai || u.so_dien_thoai || '',
            email: u.email || ''
          }));
        } else {
          setLoggedInUser(null);
        }
      } catch (_e) {
        setLoggedInUser(null);
        setAuthToken('');
      }
    };
    syncAuth();
    window.addEventListener('app:user-updated', syncAuth);
    window.addEventListener('app:logout', syncAuth);
    return () => {
      window.removeEventListener('app:user-updated', syncAuth);
      window.removeEventListener('app:logout', syncAuth);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (ev: MouseEvent) => {
      if (facilityPickerRef.current && !facilityPickerRef.current.contains(ev.target as Node)) {
        setIsFacilityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizeText = (s: string) =>
    (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

  const filteredFacilities = useMemo(() => {
    const q = normalizeText(facilitySearch.trim());
    if (!q) return unlinkedList;
    return unlinkedList.filter((cs) =>
      normalizeText(`${cs.ten_co_so} ${cs.dia_chi} ${cs.tinh_thanh || ''}`).includes(q)
    );
  }, [unlinkedList, facilitySearch]);

  // Nạp cơ sở từ ?co_so_id=... (khi bấm "Bạn là chủ sân" từ Bản đồ / Đặt sân)
  useEffect(() => {
    if (!router.isReady) return;
    const coSoId = router.query.co_so_id ? String(router.query.co_so_id) : '';
    const tenCoSo = router.query.ten_co_so ? String(router.query.ten_co_so) : '';
    const diaChi = router.query.dia_chi ? String(router.query.dia_chi) : '';
    const goiParam = router.query.goi ? String(router.query.goi) : '';

    if (goiParam) {
      setSelectedGoiCode(goiParam);
    }

    if (coSoId) {
      setForm((prev) => ({
        ...prev,
        ma_co_so: coSoId,
        ghi_chu_xac_minh: prev.ghi_chu_xac_minh || 'Đăng ký xác minh chủ sân & dùng thử 30 ngày Gói 2 - Tiêu Chuẩn'
      }));
      if (tenCoSo) {
        setSelectedCoSo({ id: Number(coSoId), ten_co_so: tenCoSo, dia_chi: diaChi });
      }
      fetch(`${API_BASE_URL}/co-so/${coSoId}`)
        .then((r) => r.json())
        .then((json) => {
          const cs = json.data?.co_so || (json.data?.id ? json.data : null);
          if (json?.success && cs) {
            setSelectedCoSo(cs);
          }
        })
        .catch(() => {});
      setTimeout(() => {
        trialSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    }

    fetch(`${API_BASE_URL}/co-so?da_lien_ket=0`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setUnlinkedList(json.data);
        }
      })
      .catch(() => {});
  }, [router.isReady, router.query.co_so_id, router.query.ten_co_so, router.query.dia_chi, router.query.goi]);

  const handleSubmitTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus(null);
    if (!loggedInUser?.id || !authToken) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng đăng nhập tài khoản trước khi đăng ký dùng thử phần mềm Chủ sân!' });
      return;
    }
    if (!form.ma_co_so) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng chọn cơ sở sân thể thao bạn sở hữu.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const isTrialPackage = selectedGoiCode === 'GOI_2_TIEU_CHUAN';
      const res = await fetch(`${API_BASE_URL}/co-so/yeu-cau-chu-san`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          ma_co_so: Number(form.ma_co_so),
          ma_nguoi_dung: loggedInUser.id,
          ho_ten: form.ho_ten,
          so_dien_thoai: form.so_dien_thoai,
          email: loggedInUser.email || form.email,
          ghi_chu_xac_minh: form.ghi_chu_xac_minh || 'Đăng ký dùng thử 30 ngày Gói 2 - Tiêu Chuẩn',
          ma_goi: isTrialPackage ? 'GOI_2_TIEU_CHUAN' : selectedGoiCode,
          la_dung_thu: isTrialPackage
        })
      });
      const json = await res.json();
      if (json.success) {
        setSubmitStatus({
          type: 'success',
          message: isTrialPackage
            ? 'Đã gửi yêu cầu thành công! Nếu Admin duyệt, hệ thống sẽ tạo tài khoản chủ sân riêng, cấp Gói 2 dùng thử 30 ngày và gửi thông tin đăng nhập đến Gmail của bạn.'
            : 'Đã gửi yêu cầu thành công! Nếu Admin duyệt, hệ thống sẽ tạo tài khoản chủ sân riêng và gửi thông tin đăng nhập đến Gmail của bạn.'
        });
      } else {
        setSubmitStatus({ type: 'error', message: json.message || 'Không thể gửi yêu cầu.' });
      }
    } catch (err: any) {
      setSubmitStatus({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlreadyChuSan =
    (loggedInUser?.vai_tro || '').toUpperCase() === 'CHU_SAN' ||
    (loggedInUser?.vai_tro || '').toUpperCase() === 'ADMIN' ||
    loggedInUser?.MaVaiTro === 4 ||
    loggedInUser?.MaVaiTro === 1;

  const coreFeatures = [
    {
      icon: <LayoutDashboard className="w-6 h-6 text-emerald-400" />,
      title: 'Dashboard Chủ Sân Chuyên Biệt',
      desc: 'Quản lý tập trung toàn bộ cơ sở, danh sách sân con, đơn giá từng khung giờ và cấu hình giờ mở/đóng cửa mỗi ngày.'
    },
    {
      icon: <Clock className="w-6 h-6 text-cyan-400" />,
      title: 'Đặt Sân Real-time & Chống Trùng Lịch',
      desc: 'Khách tự xem ca trống theo thời gian thực trên web/bản đồ 63 tỉnh. Hệ thống tự khóa giữ chỗ 2 tiếng qua Socket, loại bỏ trùng ca.'
    },
    {
      icon: <MonitorSmartphone className="w-6 h-6 text-blue-400" />,
      title: 'Màn Hình Quầy POS Cho Nhân Viên',
      desc: 'Nhân viên trực quầy thao tác check-in vào sân, đặt sân vãng lai, bán nước/dịch vụ kèm theo và in hóa đơn chỉ trong 1 chạm.'
    },
    {
      icon: <QrCode className="w-6 h-6 text-amber-400" />,
      title: 'Thanh Toán VietQR & Đối Soát Tự Động',
      desc: 'Tự động sinh mã VietQR chính xác số tiền cọc 30% hoặc 100%, thu hộ qua Sàn và hỗ trợ đối soát, rút tiền về ngân hàng Chủ sân.'
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-purple-400" />,
      title: 'Báo Cáo Doanh Thu & Lịch Cố Định',
      desc: 'Thống kê doanh thu tiền sân, dịch vụ bán kèm, tỷ lệ lấp đầy sân theo ngày/tuần/tháng và quản lý hợp đồng khách đá cố định.'
    },
    {
      icon: <Ticket className="w-6 h-6 text-rose-400" />,
      title: 'Hệ Thống Voucher Riêng Từng Cơ Sở',
      desc: 'Tự tạo mã giảm giá giờ thấp điểm, ưu đãi bạn mới hoặc khuyến mãi cuối tuần giúp giữ chân khách quay lại đặt sân đều đặn.'
    }
  ];

  const comparisonRows = [
    {
      label: 'Quản lý lịch đặt sân',
      traditional: 'Ghi sổ tay / Excel, dễ nhầm giờ khi nhiều người hỏi cùng lúc',
      sport247: 'Lịch trực quan Real-time, tự động khóa giữ chỗ khi có khách đang chọn'
    },
    {
      label: 'Thu tiền cọc & xác nhận',
      traditional: 'Chụp ảnh bill qua Zalo, chủ sân phải tự kiểm tra app ngân hàng',
      sport247: 'Sinh mã VietQR tự động, webhook xác nhận chuyển khoản trong 2–5 giây'
    },
    {
      label: 'Vận hành tại quầy & bán nước',
      traditional: 'Ghi giấy rời rạc, dễ thất thoát tiền nước, áo pitch, tiền giờ đá thêm',
      sport247: 'Màn hình POS riêng cho nhân viên, cộng dồn tiền giờ + dịch vụ chính xác'
    },
    {
      label: 'Báo cáo doanh thu & công nợ',
      traditional: 'Cuối tháng mới ngồi cộng sổ, khó kiểm soát khi có nhiều sân hoặc nhiều ca',
      sport247: 'Xem doanh thu tức thì trên Dashboard Chủ Sân mọi lúc mọi nơi'
    },
    {
      label: 'Tìm kiếm khách hàng mới',
      traditional: 'Phụ thuộc khách quen hoặc đăng bài thủ công trên mạng xã hội',
      sport247: 'Hiển thị trực tiếp trên Bản đồ 63 tỉnh & trang Đặt sân Sport247 miễn phí'
    }
  ];

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>Phần Mềm Quản Lý Sân Thể Thao Cho Chủ Sân | Sport247</title>
        <meta
          name="description"
          content="Giải pháp phần mềm quản lý sân bóng đá, pickleball, cầu lông Sport247 dành cho chủ sân: Dashboard quản trị, màn hình quầy POS, báo cáo doanh thu, thanh toán VietQR & Voucher."
        />
      </Head>

      <HeaderNav activeTab="software" />

      <main className="pt-28 pb-20 space-y-16">
        {/* 1. HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`relative overflow-hidden rounded-3xl border p-8 sm:p-12 lg:p-14 shadow-2xl ${
            isDarkMode
              ? 'bg-gradient-to-br from-slate-900 via-emerald-950/35 to-slate-950 border-emerald-900/50'
              : 'bg-gradient-to-br from-white via-emerald-50/70 to-teal-50/60 border-emerald-200'
          }`}>
            <div className="max-w-3xl space-y-5 relative z-10">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-black">
                <Sparkles className="w-3.5 h-3.5" /> GIẢI PHÁP CHUYỂN ĐỔI SỐ DÀNH CHO CHỦ SÂN THỂ THAO
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                Phần Mềm Quản Lý Sân{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                  Sport247
                </span>
              </h1>
              <p className={`text-sm sm:text-base leading-relaxed font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Giúp chủ sân tự động hóa toàn bộ quy trình <strong>đặt sân online 24/7</strong>,{' '}
                <strong>thu cọc VietQR tức thì</strong>, quản lý <strong>nhân viên quầy POS</strong>,{' '}
                theo dõi <strong>báo cáo doanh thu minh bạch</strong> và kéo thêm khách mới mỗi ngày từ Bản đồ 63 tỉnh.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#bang-gia"
                  className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black inline-flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition-all"
                >
                  <span>Xem Bảng Giá 3 Gói</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#dang-ky-dung-thu"
                  className={`px-6 py-3 rounded-2xl border text-sm font-black inline-flex items-center gap-2 transition-all ${
                    isDarkMode
                      ? 'bg-slate-900/90 border-slate-700 hover:border-emerald-500 text-white'
                      : 'bg-white border-slate-300 hover:border-emerald-500 text-slate-900'
                  }`}
                >
                  <Gift className="w-4 h-4 text-emerald-500" />
                  <span>Đăng Ký Dùng Thử 30 Ngày (Gói 2)</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-10 pt-8 border-t border-emerald-500/20">
              {[
                { k: '24/7', v: 'Khách tự đặt sân không cần chờ trực máy' },
                { k: '0%', v: 'Sai sót trùng lịch hay thất thoát ca trực' },
                { k: '3 Gói', v: 'Linh hoạt từ 1–2 sân đến không giới hạn' },
                { k: '2–5 giây', v: 'Xác nhận cọc chuyển khoản VietQR tự động' }
              ].map((stat) => (
                <div key={stat.k} className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-white/80 border-emerald-100'}`}>
                  <div className="text-xl sm:text-2xl font-black text-emerald-500">{stat.k}</div>
                  <div className="text-xs text-slate-400 font-semibold mt-0.5">{stat.v}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. LÝ DO CHỌN PHẦN MỀM SPORT247 & SO SÁNH VỚI QUẢN LÝ THỦ CÔNG */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-emerald-500">
              Vì Sao Chủ Sân Nên Chọn Sport247?
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">
              So Sánh Quản Lý Thủ Công & Phần Mềm Sport247
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Thay thế hoàn toàn sổ sách, file Excel rời rạc và việc phải trả lời tin nhắn đặt sân thủ công cả ngày.
            </p>
          </div>

          <div className={`rounded-3xl border overflow-hidden shadow-xl ${
            isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className={`border-b font-black ${
                    isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                  }`}>
                    <th className="p-4 w-1/4">Hạng Mục Vận Hành</th>
                    <th className="p-4 w-[37.5%] text-rose-500">❌ Cách Quản Lý Cũ (Sổ Sách / Zalo / Excel)</th>
                    <th className="p-4 w-[37.5%] text-emerald-500">✅ Dùng Phần Mềm Sport247</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/70' : 'divide-slate-200'}`}>
                  {comparisonRows.map((row) => (
                    <tr key={row.label} className="hover:bg-emerald-500/5 transition-colors">
                      <td className="p-4 font-black">{row.label}</td>
                      <td className="p-4 text-slate-400 font-medium">{row.traditional}</td>
                      <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400">{row.sport247}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 3. CÁC TÍNH NĂNG CỐT LÕI */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-cyan-500">
              Hệ Sinh Thái Tính Năng Cốt Lõi
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">
              Đầy Đủ Công Cụ Vận Hành Cụm Sân Chuyên Nghiệp
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {coreFeatures.map((f) => (
              <div
                key={f.title}
                className={`rounded-2xl border p-6 transition-all hover:-translate-y-1 shadow-lg ${
                  isDarkMode
                    ? 'bg-slate-900/90 border-slate-800 hover:border-emerald-500/50'
                    : 'bg-white border-slate-200 hover:border-emerald-500'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                  isDarkMode ? 'bg-slate-950 border border-slate-800' : 'bg-emerald-50 border border-emerald-100'
                }`}>
                  {f.icon}
                </div>
                <h3 className="text-base font-black mb-2">{f.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. BẢNG GIÁ 3 GÓI DỊCH VỤ */}
        <section id="bang-gia" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 scroll-mt-28">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-amber-500">
              Bảng Giá Dịch Vụ Linh Hoạt
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">
              3 Gói Phần Mềm Phù Hợp Mọi Quy Mô Sân
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Chọn gói đúng với số lượng sân và nhu cầu vận hành hiện tại — có thể nâng cấp bất cứ lúc nào khi mở rộng cơ sở.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {packages.map((pkg, index) => {
              const isPopular = Boolean(pkg.noi_bat);
              const isEnterprise = pkg.so_san_toi_da === null || pkg.so_san_toi_da === 0;
              const features = pkg.tinh_nang_list && pkg.tinh_nang_list.length > 0 ? pkg.tinh_nang_list : [];

              return (
                <div
                  key={pkg.id || pkg.ma_goi}
                  className={`relative rounded-3xl border p-6 sm:p-7 flex flex-col justify-between transition-all ${
                    isPopular
                      ? isDarkMode
                        ? 'bg-gradient-to-b from-emerald-950/60 to-slate-900 border-emerald-500 shadow-2xl shadow-emerald-600/20 ring-2 ring-emerald-500/30 lg:-translate-y-2'
                        : 'bg-gradient-to-b from-emerald-50 to-white border-emerald-500 shadow-2xl ring-2 ring-emerald-500/20 lg:-translate-y-2'
                      : isDarkMode
                        ? 'bg-slate-900/90 border-slate-800 shadow-xl'
                        : 'bg-white border-slate-200 shadow-lg'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-md flex items-center gap-1 whitespace-nowrap">
                      <Zap className="w-3.5 h-3.5" /> Phổ biến nhất
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`px-3 py-1 rounded-xl text-[11px] font-black ${
                        index === 0
                          ? 'bg-blue-500/15 text-blue-400'
                          : index === 1
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                      }`}>
                        {isEnterprise ? 'KHÔNG GIỚI HẠN SÂN' : `TỐI ĐA ${pkg.so_san_toi_da} SÂN`}
                      </span>
                      {isEnterprise && <Crown className="w-5 h-5 text-amber-400" />}
                    </div>

                    <h3 className="text-xl font-black">{pkg.ten_goi}</h3>
                    <p className="text-xs text-slate-400 mt-1.5 min-h-[34px]">{pkg.mo_ta_ngan}</p>

                    <div className="mt-5 pb-5 border-b border-slate-800/30 flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-emerald-500">
                        {Number(pkg.gia_thang || 0).toLocaleString('vi-VN')}đ
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ tháng</span>
                    </div>

                    <ul className="mt-5 space-y-3 text-xs sm:text-sm">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="font-bold">
                          Dashboard Chủ Sân & quản lý{' '}
                          <span className="text-emerald-500">
                            {isEnterprise ? 'không giới hạn sân' : `1 đến ${pkg.so_san_toi_da} sân`}
                          </span>
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="font-bold">Báo cáo doanh thu & đơn đặt sân chi tiết</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        {pkg.co_man_hinh_quay_pos ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <span className={pkg.co_man_hinh_quay_pos ? 'font-bold' : 'text-slate-500 line-through'}>
                          Màn hình quầy POS cho nhân viên
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        {pkg.co_voucher ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <span className={pkg.co_voucher ? 'font-bold' : 'text-slate-500 line-through'}>
                          Tính năng tạo & quản lý Voucher khuyến mãi
                        </span>
                      </li>
                      {features.slice(0, 2).map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-xs text-slate-400">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/80 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGoiCode(pkg.ma_goi);
                        trialSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isPopular
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25'
                          : isDarkMode
                            ? 'bg-slate-800 hover:bg-emerald-600 text-white'
                            : 'bg-slate-900 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      <span>{pkg.ma_goi === 'GOI_2_TIEU_CHUAN' ? 'Dùng Thử 30 Ngày (Miễn Phí)' : `Đăng Ký ${pkg.ten_goi}`}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bảng đối chiếu nhanh 3 gói */}
          <div className={`rounded-3xl border overflow-hidden shadow-xl ${
            isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="p-4 sm:p-5 border-b border-slate-800/30 flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-500" /> Bảng Đối Chiếu Quyền Lợi 3 Gói Dịch Vụ
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className={`border-b font-black ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                    <th className="p-4">Tính Năng Phần Mềm</th>
                    {packages.map((p) => (
                      <th key={p.ma_goi} className="p-4 text-center">{p.ten_goi}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/70' : 'divide-slate-200'}`}>
                  <tr>
                    <td className="p-4 font-bold">Số lượng sân quản lý</td>
                    {packages.map((p) => (
                      <td key={p.ma_goi} className="p-4 text-center font-black text-emerald-500">
                        {p.so_san_toi_da ? `1 đến ${p.so_san_toi_da} sân` : 'Không giới hạn sân'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold">Dashboard Chủ Sân</td>
                    {packages.map((p) => (
                      <td key={p.ma_goi} className="p-4 text-center">
                        {p.co_dashboard_chu_san ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-500 mx-auto" />}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold">Báo cáo doanh thu</td>
                    {packages.map((p) => (
                      <td key={p.ma_goi} className="p-4 text-center">
                        {p.co_bao_cao_doanh_thu ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-500 mx-auto" />}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold">Màn hình quầy cho nhân viên (POS)</td>
                    {packages.map((p) => (
                      <td key={p.ma_goi} className="p-4 text-center">
                        {p.co_man_hinh_quay_pos ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-500 mx-auto" />}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold">Tính năng Voucher khuyến mãi</td>
                    {packages.map((p) => (
                      <td key={p.ma_goi} className="p-4 text-center">
                        {p.co_voucher ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-500 mx-auto" />}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 5. FORM ĐĂNG KÝ CHỦ SÂN & DÙNG THỬ 30 NGÀY GÓI 2 */}
        <section id="dang-ky-dung-thu" ref={trialSectionRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-28">
          <div className={`rounded-3xl border p-6 sm:p-8 shadow-2xl ${
            isDarkMode ? 'bg-slate-900/95 border-emerald-500/40' : 'bg-white border-emerald-200'
          }`}>
            <div className="mb-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 text-[11px] font-black">
                  <Building2 className="w-3.5 h-3.5" /> DÀNH CHO CHỦ SÂN / ĐỐI TÁC
                </span>
                {selectedGoiCode === 'GOI_2_TIEU_CHUAN' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-black">
                    <Gift className="w-3.5 h-3.5" /> TẶNG DÙNG THỬ 30 NGÀY GÓI 2 - TIÊU CHUẨN
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-black">
                    ĐĂNG KÝ {packages.find((pkg) => pkg.ma_goi === selectedGoiCode)?.ten_goi || 'GÓI DỊCH VỤ'}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                {selectedGoiCode === 'GOI_2_TIEU_CHUAN'
                  ? 'Nhập Thông Tin Chủ Sân & Kích Hoạt Dùng Thử 30 Ngày'
                  : 'Nhập Thông Tin Chủ Sân & Gửi Yêu Cầu Đăng Ký'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sau khi gửi thông tin, Admin sẽ duyệt yêu cầu. Nếu được chấp thuận, hệ thống tạo tài khoản chủ sân riêng và gửi thông tin đăng nhập đến Gmail của bạn.
                {selectedGoiCode === 'GOI_2_TIEU_CHUAN' ? (
                  <> Gói áp dụng là <strong className="text-emerald-400">Gói 2 - Tiêu Chuẩn (miễn phí 30 ngày)</strong>. Sau 30 ngày nếu không gia hạn, gói sẽ tự động thu hồi.</>
                ) : (
                  <> Gói đăng ký: <strong className="text-emerald-400">{packages.find((pkg) => pkg.ma_goi === selectedGoiCode)?.ten_goi || 'Gói dịch vụ'}</strong>.</>
                )}
              </p>
            </div>

            {selectedCoSo && (
              <div className={`p-3.5 rounded-2xl border mb-5 flex items-start justify-between gap-2 ${
                isDarkMode ? 'bg-slate-950/80 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'
              }`}>
                <div className="min-w-0">
                  <div className="text-xs font-black text-emerald-500 truncate">{selectedCoSo.ten_co_so}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">{selectedCoSo.dia_chi}</span>
                  </div>
                </div>
                {router.query.co_so_id && (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-black shrink-0">
                    Đã chọn sân
                  </span>
                )}
              </div>
            )}

            {isAlreadyChuSan && (
              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-emerald-400 flex items-center gap-2 font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Tài khoản của bạn đã có quyền Chủ sân!</span>
                </div>
                <Link href="/chusan-dashboard" className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black shrink-0">
                  Mở Dashboard Chủ Sân
                </Link>
              </div>
            )}

            {submitStatus && (
              <div className={`p-4 rounded-2xl mb-5 flex items-start gap-2.5 text-xs ${
                submitStatus.type === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
              }`}>
                {submitStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{submitStatus.message}</span>
              </div>
            )}

            {!loggedInUser?.id || !authToken ? (
              <div className="space-y-4">
                <div className={`p-5 rounded-2xl border text-xs leading-relaxed ${
                  isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-200' : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}>
                  <p className="font-black text-sm flex items-center gap-1.5 mb-1">
                    <Lock className="w-4 h-4" /> Yêu Cầu Đăng Nhập Tài Khoản
                  </p>
                  <p>
                    Vui lòng đăng nhập tài khoản để gửi thông tin xác minh chủ sân và nhận gói dùng thử 30 ngày.
                  </p>
                </div>
                <Link
                  href="/?login=true"
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" /> Đăng Nhập / Đăng Ký Ngay
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitTrial} className="space-y-4 text-xs">
                {!router.query.co_so_id && (
                  <div ref={facilityPickerRef} className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold">Chọn cơ sở sân thể thao *</label>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {filteredFacilities.length}/{unlinkedList.length} sân khả dụng
                      </span>
                    </div>
                    <div className="relative">
                      <Search className="w-4 h-4 text-emerald-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={isFacilityDropdownOpen ? facilitySearch : (selectedCoSo ? `${selectedCoSo.ten_co_so} (${selectedCoSo.tinh_thanh || 'VN'})` : facilitySearch)}
                        onFocus={() => {
                          setIsFacilityDropdownOpen(true);
                          if (selectedCoSo && !facilitySearch) setFacilitySearch('');
                        }}
                        onChange={(e) => {
                          setFacilitySearch(e.target.value);
                          setIsFacilityDropdownOpen(true);
                        }}
                        placeholder="Tìm kiếm tên sân, địa chỉ, tỉnh thành..."
                        className={`w-full pl-10 pr-16 py-2.5 rounded-xl border outline-none transition-colors ${
                          isDarkMode
                            ? 'bg-slate-950 border-slate-700 focus:border-emerald-500 text-white placeholder:text-slate-500'
                            : 'bg-slate-50 border-slate-300 focus:border-emerald-500 text-slate-900 placeholder:text-slate-400'
                        }`}
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {(facilitySearch || selectedCoSo) && (
                          <button
                            type="button"
                            onClick={() => {
                              setFacilitySearch('');
                              setSelectedCoSo(null);
                              setForm((prev) => ({ ...prev, ma_co_so: '' }));
                              setIsFacilityDropdownOpen(true);
                            }}
                            title="Xóa chọn sân"
                            className="p-1 rounded-lg hover:bg-slate-500/20 text-slate-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsFacilityDropdownOpen((o) => !o)}
                          title="Mở danh sách sân"
                          className="p-1 rounded-lg hover:bg-slate-500/20 text-slate-400 cursor-pointer"
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform ${isFacilityDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {isFacilityDropdownOpen && (
                      <div
                        className={`mt-1.5 rounded-2xl border shadow-2xl max-h-60 overflow-y-auto z-30 relative divide-y ${
                          isDarkMode
                            ? 'bg-slate-900 border-slate-700 divide-slate-800'
                            : 'bg-white border-slate-200 divide-slate-100'
                        }`}
                      >
                        {filteredFacilities.length === 0 ? (
                          <div className="p-4 text-center text-slate-400 text-xs">
                            Không tìm thấy sân phù hợp.
                          </div>
                        ) : (
                          filteredFacilities.map((cs) => {
                            const isPicked = String(form.ma_co_so) === String(cs.id);
                            return (
                              <button
                                key={cs.id}
                                type="button"
                                onClick={() => {
                                  setForm((prev) => ({ ...prev, ma_co_so: String(cs.id) }));
                                  setSelectedCoSo(cs);
                                  setFacilitySearch('');
                                  setIsFacilityDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                                  isPicked
                                    ? isDarkMode
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-emerald-50 text-emerald-800'
                                    : isDarkMode
                                      ? 'hover:bg-slate-800/80 text-slate-200'
                                      : 'hover:bg-slate-50 text-slate-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-xs truncate">{cs.ten_co_so}</div>
                                  <div className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                                    <span className="truncate">{cs.dia_chi}</span>
                                  </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                                  isDarkMode ? 'bg-slate-800 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                                }`}>
                                  {cs.tinh_thanh || 'VN'}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block font-bold mb-1">Họ tên Chủ sân / Quản lý *</label>
                  <input
                    required
                    type="text"
                    value={form.ho_ten}
                    onChange={(e) => setForm({ ...form, ho_ten: e.target.value })}
                    placeholder="Nhập họ tên chủ sân..."
                    className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Số điện thoại xác minh *</label>
                    <input
                      required
                      type="tel"
                      value={form.so_dien_thoai}
                      onChange={(e) => setForm({ ...form, so_dien_thoai: e.target.value })}
                      placeholder="09xx xxx xxx"
                      className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${
                        isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Email nhận tài khoản (Đã khóa 🔒)</label>
                    <input
                      type="email"
                      readOnly
                      disabled
                      value={loggedInUser.email || form.email || ''}
                      className={`w-full px-3.5 py-2.5 rounded-xl border outline-none cursor-not-allowed opacity-80 ${
                        isDarkMode ? 'bg-slate-800/80 border-slate-700 text-slate-300' : 'bg-slate-200/80 border-slate-300 text-slate-600'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold mb-1">Thông tin xác minh (Giấy phép / Mô tả sân)</label>
                  <textarea
                    rows={3}
                    value={form.ghi_chu_xac_minh}
                    onChange={(e) => setForm({ ...form, ghi_chu_xac_minh: e.target.value })}
                    placeholder="Tôi là chủ sân, muốn đăng ký dùng thử 30 ngày Gói 2 quản lý cơ sở & POS..."
                    className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Gift className="w-4 h-4" />
                  <span>{isSubmitting ? 'Đang gửi thông tin...' : 'Gửi Thông Tin & Đăng Ký Dùng Thử 30 Ngày (Gói 2)'}</span>
                </button>
              </form>
            )}
          </div>
        </section>

        {/* 6. CTA LIÊN HỆ TƯ VẤN */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`rounded-3xl border p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 ${
            isDarkMode ? 'bg-slate-900 border-emerald-800/40' : 'bg-emerald-600 text-white border-emerald-500'
          }`}>
            <div className="space-y-2 text-center md:text-left">
              <h3 className="text-xl sm:text-2xl font-black flex items-center justify-center md:justify-start gap-2">
                <Users className="w-6 h-6" /> Cần Tư Vấn Riêng Cho Cụm Sân Của Bạn?
              </h3>
              <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-slate-300' : 'text-emerald-50'}`}>
                Đội ngũ kỹ thuật Sport247 hỗ trợ cài đặt dữ liệu sân, kết nối VietQR và hướng dẫn nhân viên quầy sử dụng trong ngày.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/lien-he"
                className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-black inline-flex items-center gap-2 ${
                  isDarkMode ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-white text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                <PhoneCall className="w-4 h-4" /> Liên Hệ Tư Vấn
              </Link>
              <Link
                href="/ban-do"
                className={`px-5 py-3 rounded-2xl border text-xs sm:text-sm font-black inline-flex items-center gap-2 ${
                  isDarkMode ? 'border-slate-700 hover:border-emerald-500 text-white' : 'border-emerald-300 text-white hover:bg-emerald-700'
                }`}
              >
                <MapPin className="w-4 h-4" /> Xem Bản Đồ 63 Tỉnh
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
