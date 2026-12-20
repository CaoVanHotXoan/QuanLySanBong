"use client";

import React, { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  MessageSquare,
  Sparkles,
  Loader2,
  CalendarCheck2,
  UserCheck,
  ArrowLeft,
  HelpCircle,
  ChevronDown,
  Search,
  X
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useInViewport, useRealtimeCms } from '@/hooks/useRealtimeAndLazy';
import { contentService, LienHePayload, AboutUsData } from '@/services/contentService';
import { AuthUser } from '@/pages/Login/login';

export default function LienHePage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isFaqSearchOpen, setIsFaqSearchOpen] = useState<boolean>(false);
  const [faqSearchQuery, setFaqSearchQuery] = useState<string>('');
  const [successModal, setSuccessModal] = useState<{ isOpen: boolean; title: string; message: string }>({
    isOpen: false,
    title: '',
    message: ''
  });

  const defaultFaqItems = [
    {
      tag: 'Đặt sân',
      question: 'Làm thế nào để đổi lịch hoặc hủy sân sau khi đã thanh toán thành công?',
      answer:
        'Bạn đăng nhập tài khoản, vào mục Lịch sử đặt sân (/history), chọn đơn đặt cần thay đổi rồi bấm "Đổi sân / Đổi giờ" hoặc "Hủy đơn". Hệ thống hỗ trợ đối chiếu khung giờ trống theo thời gian thực và xử lý yêu cầu hoàn tiền theo quy định của cơ sở.',
    },
    {
      tag: 'Thanh toán',
      question: 'Thời gian nhận lại tiền hoàn khi hủy sân hoặc gặp sự cố là bao lâu?',
      answer:
        'Sau khi yêu cầu hủy sân và hoàn cọc được xác nhận trên hệ thống, khoản tiền hoàn sẽ được đối soát và chuyển khoản về tài khoản ngân hàng bạn đã cung cấp trong vòng 1–3 ngày làm việc.',
    },
    {
      tag: 'Sự cố',
      question: 'Trời mưa to hoặc thời tiết xấu không thể thi đấu thì xử lý như thế nào?',
      answer:
        'Nếu thời tiết xấu bất khả kháng khiến sân không thể tổ chức thi đấu, bạn vui lòng liên hệ trực tiếp số hotline của cơ sở hoặc gửi yêu cầu tại trang Liên hệ để được chủ sân hỗ trợ dời sang khung giờ/ngày khác hoặc hoàn tiền cọc.',
    },
    {
      tag: 'Đặt sân',
      question: 'Làm sao để biết chủ sân đã ghi nhận lịch đặt của tôi?',
      answer:
        'Ngay khi bạn hoàn tất chuyển khoản VietQR/PayOS, webhook tự động xác nhận giao dịch trong vài giây, chuyển trạng thái đơn sang "Đã cọc" / "Đã thanh toán", đồng bộ tức thời lên màn hình POS của chủ sân và hiển thị rõ trong Lịch sử đặt sân của bạn.',
    },
    {
      tag: 'Chi phí',
      question: 'Sport247 có thu thêm phụ phí đặt chỗ hay chênh lệch giá sân không?',
      answer:
        'Không. Giá sân hiển thị trên Sport247 được đồng bộ trực tiếp từ bảng giá niêm yết của từng cơ sở (bao gồm hệ số khung giờ thường hoặc khung giờ vàng), khách hàng chỉ thanh toán tiền cọc 30% hoặc toàn bộ theo đúng đơn giá công khai.',
    },
    {
      tag: 'Hóa đơn',
      question: 'Tôi có thể yêu cầu xuất hóa đơn đỏ (VAT) cho cơ quan hoặc công ty không?',
      answer:
        'Có. Bạn có thể ghi chú thông tin xuất hóa đơn (Tên công ty, Mã số thuế, Email nhận hóa đơn điện tử) ngay khi đặt sân hoặc gửi qua biểu mẫu Liên hệ bên trên để Sport247 chuyển thông tin cho đơn vị quản lý sân hỗ trợ xuất hóa đơn theo quy định.',
    },
  ];
  const [faqItems, setFaqItems] = useState<Array<{ id?: number; tag: string; question: string; answer: string; tieu_bieu?: boolean }>>(
    defaultFaqItems.map((it) => ({ ...it, tieu_bieu: true }))
  );
  const [aboutData, setAboutData] = useState<AboutUsData | null>(null);

  const normalizeSearchText = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();

  const normalizedFaqQuery = normalizeSearchText(faqSearchQuery);
  const featuredFaqItems = faqItems.filter((item) => item.tieu_bieu !== false);
  const filteredFaqItems = normalizedFaqQuery
    ? faqItems.filter((item) => {
        const haystack = normalizeSearchText(`${item.tag} ${item.question} ${item.answer}`);
        return haystack.includes(normalizedFaqQuery);
      })
    : (featuredFaqItems.length > 0 ? featuredFaqItems : faqItems);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [useAccountInfo, setUseAccountInfo] = useState<boolean>(false);

  const [targetCoSo, setTargetCoSo] = useState<{ id: number; ten_co_so: string; dia_chi?: string; tinh?: string } | null>(null);
  const [conciergeTime, setConciergeTime] = useState({
    ngay_da: new Date().toISOString().split('T')[0],
    gio_bat_dau: '18:00',
    thoi_luong_phut: 60
  });

  const [formData, setFormData] = useState<LienHePayload>({
    ho_ten: '',
    email: '',
    so_dien_thoai: '',
    tieu_de: 'Đặt sân sự kiện / Giải đấu',
    noi_dung: '',
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const { ref: faqSectionRef, hasEntered: faqInView } = useInViewport<HTMLElement>('200px');
  const [isLoadingFaq, setIsLoadingFaq] = useState<boolean>(false);

  const loadAboutUs = React.useCallback(() => {
    contentService.getAboutUs()
      .then(res => {
        if (res?.success && res.data) {
          setAboutData(res.data);
        }
      })
      .catch(err => console.warn('LienHe getAboutUs error:', err));
  }, []);

  const loadFaqList = React.useCallback(() => {
    setIsLoadingFaq(true);
    contentService.getCauHoiList()
      .then(res => {
        if (res?.success && Array.isArray(res.data)) {
          setFaqItems(
            res.data.map((item) => ({
              id: item.id,
              tag: item.nhan || 'Chung',
              question: item.cau_hoi,
              answer: item.cau_tra_loi,
              tieu_bieu: (item.tieu_bieu as any) == 1 || (item.tieu_bieu as any) === true,
            }))
          );
        }
      })
      .catch(err => console.warn('LienHe getCauHoiList error:', err))
      .finally(() => setIsLoadingFaq(false));
  }, []);

  React.useEffect(() => {
    loadAboutUs();

    // Lấy thông tin tài khoản đang đăng nhập từ localStorage
    try {
      const savedAuthUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
      if (savedAuthUser) {
        const parsed: AuthUser = JSON.parse(savedAuthUser);
        setCurrentUser(parsed);
      }
    } catch (e) {
      console.warn('Lỗi đọc auth_user:', e);
    }
  }, [loadAboutUs]);

  // Lướt tới khối FAQ mới tải dữ liệu từ SQL Server
  React.useEffect(() => {
    if (!faqInView) return;
    loadFaqList();
  }, [faqInView, loadFaqList]);

  // Real-time đồng bộ từ Dashboard Admin qua Socket.IO
  useRealtimeCms(['about'], loadAboutUs, true);
  useRealtimeCms(['faq'], loadFaqList, faqInView);

  React.useEffect(() => {
    if (!router.isReady) return;
    const coSoId = router.query.co_so_id ? Number(router.query.co_so_id) : 0;
    const tenCoSo = router.query.ten_co_so ? String(router.query.ten_co_so) : '';
    const diaChi = router.query.dia_chi ? String(router.query.dia_chi) : '';
    const tinh = router.query.tinh ? String(router.query.tinh) : '';

    if (coSoId > 0) {
      setTargetCoSo({ id: coSoId, ten_co_so: tenCoSo || `Cơ sở #${coSoId}`, dia_chi: diaChi, tinh });
      setFormData((prev) => ({
        ...prev,
        tieu_de: `Đặt hộ / Liên hệ sân: ${tenCoSo || `#${coSoId}`}`,
        noi_dung: prev.noi_dung || `Tôi muốn liên hệ đặt sân tại ${tenCoSo || `Cơ sở #${coSoId}`}.`
      }));
    } else {
      setTargetCoSo(null);
    }
  }, [router.isReady, router.query.co_so_id, router.query.ten_co_so, router.query.dia_chi, router.query.tinh]);

  const handleToggleUseAccountInfo = (checked: boolean) => {
    setUseAccountInfo(checked);
    if (checked) {
      let user = currentUser;
      if (!user) {
        try {
          const savedAuthUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
          if (savedAuthUser) {
            user = JSON.parse(savedAuthUser);
            setCurrentUser(user);
          }
        } catch (e) {}
      }

      if (user) {
        setFormData((prev) => ({
          ...prev,
          ho_ten: user?.ho_ten || '',
          so_dien_thoai: (user?.so_dien_thoai || '').replace(/\D/g, '').slice(0, 10),
          email: user?.email || '',
        }));
      } else {
        setSubmitStatus({
          type: 'error',
          message: 'Bạn chưa đăng nhập! Vui lòng đăng nhập ở góc trên để tự động điền thông tin, hoặc tự nhập thông tin bên dưới.',
        });
        setUseAccountInfo(false);
      }
    } else {
      // Khi bỏ tích thì xóa các thông tin tự điền để người dùng tự gõ
      setFormData((prev) => ({
        ...prev,
        ho_ten: '',
        so_dien_thoai: '',
        email: '',
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus(null);

    const phoneDigits = formData.so_dien_thoai.replace(/\D/g, '');

    if (!formData.ho_ten.trim() || !formData.noi_dung.trim()) {
      setSubmitStatus({
        type: 'error',
        message: 'Vui lòng điền đầy đủ Họ và tên và Nội dung liên hệ!',
      });
      return;
    }

    if (phoneDigits.length !== 10 || !phoneDigits.startsWith('0')) {
      setSubmitStatus({
        type: 'error',
        message: 'Số điện thoại không hợp lệ! Vui lòng nhập đúng 10 chữ số (Ví dụ: 0912345678).',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token')) : null;
      const conciergeHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) conciergeHeaders['Authorization'] = `Bearer ${token}`;
      const res = targetCoSo
        ? await fetch(`${apiBase}/co-so/yeu-cau-dat-ho`, {
            method: 'POST',
            headers: conciergeHeaders,
            body: JSON.stringify({
              ma_co_so: targetCoSo.id,
              ten_khach_hang: formData.ho_ten.trim(),
              so_dien_thoai: phoneDigits,
              email: formData.email?.trim() || undefined,
              ngay_da: conciergeTime.ngay_da,
              gio_bat_dau: conciergeTime.gio_bat_dau,
              thoi_luong_phut: conciergeTime.thoi_luong_phut,
              ghi_chu: formData.noi_dung.trim()
            })
          }).then((r) => r.json())
        : await contentService.sendLienHe(formData);
      if (res?.success) {
        const successMsg = res.message || 'Gửi liên hệ thành công! Ban quản lý Sport247 sẽ liên hệ lại với bạn trong thời gian sớm nhất.';
        setSubmitStatus({
          type: 'success',
          message: successMsg,
        });
        setSuccessModal({
          isOpen: true,
          title: targetCoSo ? 'Gửi Yêu Cầu Đặt Hộ Thành Công!' : 'Gửi Liên Hệ Thành Công!',
          message: successMsg,
        });
        setUseAccountInfo(false);
        setFormData({
          ho_ten: '',
          email: '',
          so_dien_thoai: '',
          tieu_de: 'Đặt sân sự kiện / Giải đấu',
          noi_dung: '',
        });
      } else {
        setSubmitStatus({
          type: 'error',
          message: res.message || 'Không thể gửi tin nhắn lúc này. Vui lòng liên hệ Hotline 0816344504!',
        });
      }
    } catch (error: any) {
      console.error('Lỗi gửi liên hệ:', error);
      setSubmitStatus({
        type: 'error',
        message: error.message || 'Lỗi kết nối máy chủ. Vui lòng thử lại sau!',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>Liên Hệ & Góp Ý | Sport247</title>
        <meta name="description" content="Liên hệ với ban quản trị sân thể thao Sport247 để đặt lịch giải đấu, sự kiện hoặc gửi ý kiến đóng góp." />
      </Head>

      <HeaderNav activeTab="contact" />

      <main className="pt-20 md:pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* HERO TITLE */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mb-4">
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            Hỗ Trợ & Chăm Sóc Khách Hàng 24/7
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-4">
            Liên Hệ Với <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">Sport247</span>
          </h1>
          <p className={`text-sm sm:text-base leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
            Bạn có câu hỏi về việc đặt sân, tổ chức giải bóng đá doanh nghiệp hay muốn đóng góp ý kiến để hoàn thiện chất lượng dịch vụ? Hãy gửi tin nhắn cho chúng tôi ngay bên dưới.
          </p>
        </div>

        {/* GRID FORM LIÊN HỆ & THÔNG TIN TRỰC TIẾP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* CỘT TRÁI: FORM LIÊN HỆ */}
          <div className={`lg:col-span-7 p-6 sm:p-10 rounded-3xl border ${
            isDarkMode ? 'bg-slate-900/70 border-slate-800 shadow-2xl' : 'bg-white border-slate-200 shadow-xl'
          }`}>
            <h2 className="text-xl sm:text-2xl font-black mb-2 flex items-center gap-2">
              <Send className="w-5 h-5 text-emerald-400" />
              Gửi Tin Nhắn Cho Ban Quản Lý
            </h2>
            <p className={`text-xs sm:text-sm mb-6 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
              Mọi ý kiến của bạn sẽ được lưu trữ trực tiếp trên hệ thống và xử lý trong vòng 30 phút.
            </p>

            {submitStatus && (
              <div className={`p-4 rounded-2xl mb-6 flex items-start gap-3 text-xs sm:text-sm ${
                submitStatus.type === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
              }`}>
                {submitStatus.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <span>{submitStatus.message}</span>
              </div>
            )}

            {targetCoSo && (
              <div className={`mb-5 p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                isDarkMode ? 'bg-amber-950/25 border-amber-500/40' : 'bg-amber-50 border-amber-300'
              }`}>
                <div className="text-xs">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-black text-[10px] mb-1">
                    LIÊN HỆ ĐẶT HỘ SÂN TỪ BẢN ĐỒ
                  </span>
                  <div className="font-black text-sm">{targetCoSo.ten_co_so}</div>
                  {targetCoSo.dia_chi && <div className="text-slate-400 mt-0.5">{targetCoSo.dia_chi}</div>}
                </div>
                <Link href="/ban-do" className="text-[11px] font-bold text-emerald-400 hover:underline flex items-center gap-1 shrink-0">
                  <ArrowLeft className="w-3.5 h-3.5" /> Bản đồ
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Tùy chọn tự động lấy thông tin tài khoản đang đăng nhập */}
              <div className={`p-3.5 rounded-2xl border transition-all ${
                useAccountInfo
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 shadow-sm shadow-emerald-500/10'
                  : isDarkMode
                    ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="auto-fill-user-info"
                    checked={useAccountInfo}
                    onChange={(e) => handleToggleUseAccountInfo(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400 focus:ring-offset-0 accent-emerald-500 cursor-pointer"
                  />
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                    <UserCheck className={`w-4 h-4 shrink-0 transition-colors ${useAccountInfo ? 'text-emerald-500' : isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                    <span>Lấy thông tin tài khoản đang đăng nhập để tự động điền</span>
                  </div>
                </label>

                {useAccountInfo && currentUser && (
                  <div className={`mt-2.5 pt-2 border-t pl-7 text-[11px] flex flex-wrap items-center gap-x-4 gap-y-1 ${
                    isDarkMode ? 'border-emerald-500/20 text-slate-400' : 'border-emerald-500/30 text-slate-700 font-medium'
                  }`}>
                    <span>Họ tên: <strong className={`font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{currentUser.ho_ten}</strong></span>
                    {currentUser.so_dien_thoai && (
                      <span>SĐT: <strong className={`font-mono font-semibold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{currentUser.so_dien_thoai}</strong></span>
                    )}
                    {currentUser.email && (
                      <span>Email: <strong className={`font-mono font-semibold ${isDarkMode ? 'text-cyan-400' : 'text-cyan-700'}`}>{currentUser.email}</strong></span>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Họ và tên <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.ho_ten}
                    onChange={(e) => setFormData({ ...formData, ho_ten: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm outline-none border transition-all ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Số điện thoại (10 số) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    inputMode="numeric"
                    value={formData.so_dien_thoai}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData({ ...formData, so_dien_thoai: digits });
                    }}
                    placeholder="0912345678"
                    className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm outline-none border transition-all ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Địa chỉ Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm outline-none border transition-all ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-emerald-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Chủ đề / Nhu cầu liên hệ
                  </label>
                  <select
                    value={formData.tieu_de}
                    onChange={(e) => setFormData({ ...formData, tieu_de: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm outline-none border transition-all ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-emerald-500' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white'
                    }`}
                  >
                    <option value="Đặt sân sự kiện / Giải đấu">Đặt sân sự kiện / Giải đấu</option>
                    <option value="Thuê sân định kỳ theo tháng">Thuê sân định kỳ theo tháng</option>
                    <option value="Tìm đối thủ đá giao hữu">Tìm đối thủ đá giao hữu</option>
                    <option value="Khiếu nại / Góp ý dịch vụ">Khiếu nại / Góp ý dịch vụ</option>
                    <option value="Khác">Nhu cầu khác</option>
                    {targetCoSo && (
                      <option value={`Đặt hộ / Liên hệ sân: ${targetCoSo.ten_co_so}`}>
                        Đặt hộ / Liên hệ sân: {targetCoSo.ten_co_so}
                      </option>
                    )}
                  </select>
                </div>
              </div>

              {targetCoSo && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Ngày dự kiến đá</label>
                    <input
                      type="date"
                      value={conciergeTime.ngay_da}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setConciergeTime({ ...conciergeTime, ngay_da: e.target.value })}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${
                        isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Giờ bắt đầu</label>
                    <input
                      type="time"
                      value={conciergeTime.gio_bat_dau}
                      onChange={(e) => setConciergeTime({ ...conciergeTime, gio_bat_dau: e.target.value })}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${
                        isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Thời lượng</label>
                    <select
                      value={conciergeTime.thoi_luong_phut}
                      onChange={(e) => setConciergeTime({ ...conciergeTime, thoi_luong_phut: Number(e.target.value) })}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${
                        isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <option value={60}>60 phút</option>
                      <option value={90}>90 phút</option>
                      <option value={120}>120 phút</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  Nội dung chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.noi_dung}
                  onChange={(e) => setFormData({ ...formData, noi_dung: e.target.value })}
                  placeholder="Vui lòng nhập chi tiết thông tin bạn muốn trao đổi cùng Sport247..."
                  className={`w-full px-4 py-3 rounded-xl text-xs sm:text-sm outline-none border transition-all resize-none ${
                    isDarkMode 
                      ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50' 
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi tin nhắn...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Gửi Liên Hệ Ngay</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* CỘT PHẢI: THÔNG TIN TRỰC TIẾP & BẢN ĐỒ */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Box Thông tin liên hệ trực tiếp */}
            <div className={`p-6 sm:p-8 rounded-3xl border space-y-6 ${
              isDarkMode ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
            }`}>
              <h3 className="text-lg font-black flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                Thông Tin Trực Tiếp
              </h3>

              <div className={`space-y-4 text-xs sm:text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Hotline tư vấn & Đặt sân:</div>
                    <div className={`font-bold text-base font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {aboutData?.hotline || '0816344504'}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Hòm thư điện tử:</div>
                    <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {aboutData?.email || 'sinhvienxoan@gmail.com'}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Thời gian mở cửa:</div>
                    <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>06:00 - 19:00 (Tất cả các ngày trong tuần)</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Địa chỉ trung tâm:</div>
                    <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {aboutData?.dia_chi || 'Biên Hòa - Đồng Nai'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Box Đặt sân nhanh */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border border-emerald-500/30">
              <h4 className="font-black text-sm text-white flex items-center gap-2 mb-1">
                <CalendarCheck2 className="w-4 h-4 text-emerald-400" />
                Cần sân đá bóng gấp hôm nay?
              </h4>
              <p className="text-xs text-slate-300 mb-4">
                Xem ma trận lịch trống và giữ chỗ tự động chỉ trong 30 giây trên trang chủ.
              </p>
              <Link
                href="/dat-san"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-md shadow-emerald-500/20"
              >
                📅 Xem Lịch Sân Trống
              </Link>
            </div>

          </div>

        </div>

        {/* KHỐI CÂU HỎI THƯỜNG GẶP (FAQ ACCORDION - LƯỚT TỚI MỚI TẢI + REALTIME) */}
        <section
          ref={faqSectionRef}
          className={`mt-8 sm:mt-10 rounded-3xl border p-6 sm:p-8 shadow-xl transition-colors ${
            isDarkMode
              ? 'bg-[#0b132b] border-emerald-900/50 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold mb-3 ${
                  isDarkMode
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Giải đáp tức thì
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                Câu hỏi thường gặp của người chơi
              </h2>
            </div>

            <div className="flex items-center justify-end shrink-0">
              {!isFaqSearchOpen ? (
                <button
                  type="button"
                  onClick={() => setIsFaqSearchOpen(true)}
                  title="Tìm kiếm câu hỏi"
                  aria-label="Tìm kiếm câu hỏi"
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50/50'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>
              ) : (
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border w-full sm:w-72 transition-all ${
                    isDarkMode
                      ? 'bg-[#070d1e] border-emerald-500/60 text-white'
                      : 'bg-slate-50 border-emerald-400 text-slate-900'
                  }`}
                >
                  <Search className="w-4 h-4 text-emerald-500 shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    value={faqSearchQuery}
                    onChange={(e) => {
                      setFaqSearchQuery(e.target.value);
                      setOpenFaqIndex(0);
                    }}
                    placeholder="Tìm kiếm câu hỏi..."
                    className="w-full bg-transparent text-xs sm:text-sm font-medium outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFaqSearchQuery('');
                      setIsFaqSearchOpen(false);
                    }}
                    title="Đóng tìm kiếm"
                    aria-label="Đóng tìm kiếm"
                    className="p-0.5 rounded-md text-slate-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {(!faqInView || isLoadingFaq) ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3].map((sk) => (
                  <div
                    key={sk}
                    className={`h-14 rounded-2xl border ${
                      isDarkMode ? 'bg-[#070d1e]/60 border-slate-800' : 'bg-slate-100 border-slate-200'
                    }`}
                  />
                ))}
              </div>
            ) : filteredFaqItems.length === 0 ? (
              <div
                className={`rounded-2xl border p-6 text-center text-xs sm:text-sm ${
                  isDarkMode
                    ? 'bg-[#070d1e]/60 border-slate-800 text-slate-400'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                Không tìm thấy câu hỏi phù hợp với từ khóa{' '}
                <strong className={isDarkMode ? 'text-white' : 'text-slate-800'}>
                  &ldquo;{faqSearchQuery}&rdquo;
                </strong>
                .{' '}
                <button
                  type="button"
                  onClick={() => setFaqSearchQuery('')}
                  className="font-bold text-emerald-500 hover:underline cursor-pointer ml-1"
                >
                  Xóa tìm kiếm
                </button>
              </div>
            ) : (
              filteredFaqItems.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isDarkMode
                      ? isOpen
                        ? 'bg-[#070d1e] border-emerald-500/50'
                        : 'bg-[#070d1e]/70 border-slate-800 hover:border-slate-700'
                      : isOpen
                        ? 'bg-slate-50/70 border-emerald-300'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          isDarkMode
                            ? 'bg-slate-800 text-slate-300 border border-slate-700'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {item.tag}
                      </span>
                      <span className="font-extrabold text-sm sm:text-[15px] leading-snug">
                        {item.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-emerald-500' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      className={`px-4 sm:px-5 pb-4 pt-1 text-xs sm:text-sm leading-relaxed border-t ${
                        isDarkMode
                          ? 'text-slate-300 border-slate-800/80'
                          : 'text-slate-600 border-slate-100'
                      }`}
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })
            )}
          </div>
        </section>

      </main>

      {/* Modal Thông Báo Gửi Liên Hệ Thành Công */}
      {successModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl text-center space-y-4 ${
            isDarkMode ? 'bg-slate-900 border-emerald-500/40 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex justify-end -mt-2 -mr-2">
              <button
                type="button"
                onClick={() => setSuccessModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto -mt-4">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {successModal.title}
            </h3>
            <p className={`text-xs sm:text-sm leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {successModal.message}
            </p>
            <button
              type="button"
              onClick={() => setSuccessModal((prev) => ({ ...prev, isOpen: false }))}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/20 cursor-pointer transition-all"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
