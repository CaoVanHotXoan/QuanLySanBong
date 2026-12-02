"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Building2, CheckCircle2, AlertCircle, Lock, ArrowLeft, MapPin, ShieldCheck, KeyRound, Search, X, ChevronDown } from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface CoSoOption {
  id: number;
  ten_co_so: string;
  dia_chi: string;
  tinh_thanh?: string;
  da_lien_ket?: boolean;
  ma_chu_san?: number | null;
}

export default function DangKyChuSanPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);

  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [authToken, setAuthToken] = useState<string>('');

  const [selectedCoSo, setSelectedCoSo] = useState<CoSoOption | null>(null);
  const [unlinkedList, setUnlinkedList] = useState<CoSoOption[]>([]);
  const [facilitySearch, setFacilitySearch] = useState<string>('');
  const [isFacilityDropdownOpen, setIsFacilityDropdownOpen] = useState<boolean>(false);
  const facilityPickerRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState({
    ma_co_so: '',
    ho_ten: '',
    so_dien_thoai: '',
    email: '',
    ghi_chu_xac_minh: ''
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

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

  // Nạp cơ sở từ ?co_so_id=... hoặc tải danh sách sân tham khảo để chọn
  useEffect(() => {
    if (!router.isReady) return;
    const coSoId = router.query.co_so_id ? String(router.query.co_so_id) : '';
    const tenCoSo = router.query.ten_co_so ? String(router.query.ten_co_so) : '';
    const diaChi = router.query.dia_chi ? String(router.query.dia_chi) : '';
    const tenGoi = router.query.ten_goi ? String(router.query.ten_goi) : '';

    if (tenGoi) {
      setForm((prev) => ({
        ...prev,
        ghi_chu_xac_minh: prev.ghi_chu_xac_minh || `Đăng ký sử dụng phần mềm: ${tenGoi}`
      }));
    }

    if (coSoId) {
      setForm((prev) => ({ ...prev, ma_co_so: coSoId }));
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
    }

    fetch(`${API_BASE_URL}/co-so?da_lien_ket=0`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setUnlinkedList(json.data);
        }
      })
      .catch(() => {});
  }, [router.isReady, router.query.co_so_id, router.query.ten_co_so, router.query.dia_chi, router.query.ten_goi]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!loggedInUser?.id || !authToken) {
      setStatus({ type: 'error', message: 'Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu nhận quyền Chủ sân!' });
      return;
    }
    if (!form.ma_co_so) {
      setStatus({ type: 'error', message: 'Vui lòng chọn cơ sở sân thể thao bạn sở hữu.' });
      return;
    }

    setIsSubmitting(true);
    try {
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
          ghi_chu_xac_minh: form.ghi_chu_xac_minh,
          ma_goi: router.query.goi ? String(router.query.goi) : undefined
        })
      });
      const json = await res.json();
      if (json.success) {
        setStatus({
          type: 'success',
          message: json.message || 'Đã gửi yêu cầu xác nhận Chủ sân thành công! Sau khi Admin duyệt, tài khoản của bạn sẽ mở khóa trang Dashboard Chủ Sân.'
        });
      } else {
        setStatus({ type: 'error', message: json.message || 'Không thể gửi yêu cầu.' });
      }
    } catch (err: any) {
      setStatus({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlreadyChuSan =
    (loggedInUser?.vai_tro || '').toUpperCase() === 'CHU_SAN' ||
    (loggedInUser?.vai_tro || '').toUpperCase() === 'ADMIN' ||
    loggedInUser?.MaVaiTro === 4 ||
    loggedInUser?.MaVaiTro === 1;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>Đăng Ký Nhận Quyền Chủ Sân | Sport247</title>
      </Head>

      <HeaderNav activeTab={router.query.goi ? 'software' : 'map'} />

      <main className="flex-1 pt-32 pb-16 max-w-2xl w-full mx-auto px-4">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/ban-do" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Quay lại Bản Đồ Sân
          </Link>
          {router.query.goi && (
            <Link href="/phan-mem#bang-gia" className="text-xs font-bold text-slate-400 hover:text-emerald-500 hover:underline">
              ← Xem lại Bảng Giá Gói
            </Link>
          )}
        </div>

        <div className={`rounded-3xl border p-6 sm:p-8 shadow-2xl ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 text-[11px] font-black">
                <Building2 className="w-3.5 h-3.5" /> DÀNH CHO CHỦ SÂN / ĐỐI TÁC
              </span>
              <h1 className="text-2xl font-black mt-2">Đăng Ký Nhận Quyền Quản Lý Sân</h1>
              <p className="text-xs text-slate-400 mt-1">
                Xác minh quyền sở hữu để mở khóa tính năng đặt sân Online, quản lý lịch POS & doanh thu.
              </p>
            </div>
          </div>

          {router.query.ten_goi && (
            <div className="mb-4 p-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-400">
                💻 Gói phần mềm đã chọn: <strong>{String(router.query.ten_goi)}</strong>
              </span>
              <Link href="/phan-mem#bang-gia" className="text-[11px] font-black text-emerald-400 hover:underline">
                Đổi gói khác
              </Link>
            </div>
          )}

          {selectedCoSo && (
            <div className={`p-3.5 rounded-2xl border mb-5 ${
              isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="text-xs font-black text-emerald-400">{selectedCoSo.ten_co_so}</div>
              <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>{selectedCoSo.dia_chi}</span>
              </div>
            </div>
          )}

          {isAlreadyChuSan && (
            <div className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="text-xs text-emerald-300 flex items-center gap-2 font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Tài khoản của bạn đã có quyền Chủ sân!</span>
              </div>
              <Link href="/chusan-dashboard" className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black shrink-0">
                Mở Dashboard Chủ Sân
              </Link>
            </div>
          )}

          {status && (
            <div className={`p-4 rounded-2xl mb-5 flex items-start gap-2.5 text-xs ${
              status.type === 'success'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
            }`}>
              {status.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>{status.message}</span>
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
                  Để gửi yêu cầu nhận quyền quản lý sân và được Admin cấp nút truy cập <strong>Dashboard Chủ Sân</strong>, bạn vui lòng đăng nhập tài khoản trước.
                </p>
              </div>
              <Link
                href="/?login=true"
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" /> Đăng Nhập / Đăng Ký Ngay
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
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
                      className={`mt-1.5 rounded-2xl border shadow-2xl max-h-64 overflow-y-auto z-30 relative divide-y ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-700 divide-slate-800'
                          : 'bg-white border-slate-200 divide-slate-100'
                      }`}
                    >
                      {filteredFacilities.length === 0 ? (
                        <div className="p-4 text-center text-slate-400 text-xs">
                          Không tìm thấy sân phù hợp với từ khóa &ldquo;{facilitySearch}&rdquo;.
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
                  placeholder="Tên chủ sân"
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
                    title="Email cố định theo tài khoản đang đăng nhập"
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
                  placeholder="Tôi là chủ sân, muốn mở tính năng quản lý POS & Đặt Online..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black cursor-pointer shadow-lg transition-all"
              >
                {isSubmitting ? 'Đang gửi yêu cầu...' : '🏢 Gửi Yêu Cầu Xác Minh Chủ Sân'}
              </button>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
