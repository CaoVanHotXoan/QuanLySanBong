"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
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
  Gift,
  Download,
  RefreshCw
} from 'lucide-react';
import { VietQR } from 'vietqr';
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

interface PackagePaymentData {
  orderCode: number;
  ma_yeu_cau_chu_san: number;
  ma_co_so: number;
  ten_co_so: string;
  ma_goi_dich_vu: number;
  ten_goi: string;
  so_thang: number;
  amount: number;
  description: string;
  checkoutUrl: string | null;
  bin: string | null;
  accountNumber: string | null;
  accountName: string | null;
  status: string;
}

export function usePhanMemPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);
  const [packages, setPackages] = useState<GoiDichVuItem[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);
  const [packagesError, setPackagesError] = useState('');

  // State đăng ký dùng thử 30 ngày Gói 2 cho Chủ sân
  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [selectedCoSo, setSelectedCoSo] = useState<any>(null);
  const [unlinkedList, setUnlinkedList] = useState<any[]>([]);
  const [loaiSanList, setLoaiSanList] = useState<string[]>([
    'Bóng Đá',
    'Quần Vợt',
    'Cầu Lông',
    'Bóng Rổ',
    'Bóng Bàn',
    'Pickleball',
    'Bóng Chuyền'
  ]);
  const [tinhList, setTinhList] = useState<string[]>([]);
  const [selectedExistingSport, setSelectedExistingSport] = useState<string>('ALL');
  const [selectedFilterTinh, setSelectedFilterTinh] = useState<string>('');
  const [selectedFilterPhuongXa, setSelectedFilterPhuongXa] = useState<string>('');
  const [phuongXaOptions, setPhuongXaOptions] = useState<Array<{ phuong_xa: string; ten_phuong_xa: string }>>([]);
  const [isLoadingPhuongXa, setIsLoadingPhuongXa] = useState<boolean>(false);
  const [openCascadeDropdown, setOpenCascadeDropdown] = useState<'tinh' | 'phuong' | 'co_so' | null>(null);
  const facilityPickerRef = useRef<HTMLDivElement>(null);
  const [newPhuongXaOptions, setNewPhuongXaOptions] = useState<Array<{ phuong_xa: string; ten_phuong_xa: string }>>([]);
  const [isLoadingNewPhuongXa, setIsLoadingNewPhuongXa] = useState<boolean>(false);
  const [openNewLocationDropdown, setOpenNewLocationDropdown] = useState<'tinh' | 'phuong' | null>(null);
  const newLocationPickerRef = useRef<HTMLDivElement>(null);
  const trialSectionRef = useRef<HTMLElement>(null);
  const [selectedGoiCode, setSelectedGoiCode] = useState<string>('GOI_2_TIEU_CHUAN');
  const [selectedAction, setSelectedAction] = useState<'PURCHASE' | 'TRIAL'>('PURCHASE');
  const [facilityMode, setFacilityMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [paymentData, setPaymentData] = useState<PackagePaymentData | null>(null);
  const [paymentPaid, setPaymentPaid] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentQrDataUrl, setPaymentQrDataUrl] = useState('');
  const [paymentQrError, setPaymentQrError] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);

  useEffect(() => {
    if (!paymentError) return;
    const timer = setTimeout(() => setPaymentError(''), 5000);
    return () => clearTimeout(timer);
  }, [paymentError]);
  const [newFacility, setNewFacility] = useState({
    ten_co_so: '',
    dia_chi: '',
    quan_huyen: '',
    tinh_thanh: '',
    loai_san_chinh: 'Bóng Đá'
  });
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
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json?.success || !Array.isArray(json.data)) {
          throw new Error(json?.message || 'Không thể tải bảng giá từ máy chủ.');
        }
        setPackages(json.data);
      })
      .catch((error: Error) => setPackagesError(error.message))
      .finally(() => setIsLoadingPackages(false));
  }, []);

  useEffect(() => {
    fetch(`${API_BASE_URL}/dat-san/loai-san`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          const names = res.data
            .map((l: any) => String(l.ten_loai || '').trim())
            .filter((name: string) => name && !name.toLowerCase().includes('dự bị'));
          if (names.length > 0) setLoaiSanList(names);
        }
      })
      .catch(() => {});
    fetch(`${API_BASE_URL}/co-so/ban-do/thong-ke`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data?.tinhThanh)) {
          const names = Array.from(
            new Set(
              res.data.tinhThanh
                .map((t: any) => String(t.ten_ngan || t.ten_tinh || '').trim())
                .filter(Boolean)
            )
          ) as string[];
          names.sort((a, b) => a.localeCompare(b, 'vi'));
          setTinhList(names);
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
        setOpenCascadeDropdown(null);
      }
      if (newLocationPickerRef.current && !newLocationPickerRef.current.contains(ev.target as Node)) {
        setOpenNewLocationDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizeText = (s: string) =>
    (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

  const matchesProvince = (cs: any, tinh: string) => {
    if (!tinh) return false;
    const tinhNorm = normalizeText(tinh.trim());
    const csTinhNorm = normalizeText((cs.tinh_thanh || '').trim());
    if (!csTinhNorm) return false;
    return csTinhNorm === tinhNorm || csTinhNorm.includes(tinhNorm) || tinhNorm.includes(csTinhNorm);
  };

  const matchesWard = (cs: any, wardFull: string, wardShort?: string) => {
    if (!wardFull) return false;
    const fullNorm = normalizeText(wardFull.trim());
    const shortNorm = normalizeText((wardShort || wardFull.replace(/^(Phường|Xã|Thị trấn)\s+/i, '')).trim());
    const qhNorm = normalizeText((cs.quan_huyen || '').trim());
    const dcNorm = normalizeText((cs.dia_chi || '').trim());
    if (qhNorm && (qhNorm === fullNorm || qhNorm === shortNorm || qhNorm.includes(shortNorm))) return true;
    return Boolean(shortNorm && dcNorm.includes(shortNorm));
  };

  // Nạp danh sách Phường/Xã theo Tỉnh/Thành phố đã chọn (sp_LayPhuongXaTheoTinh)
  useEffect(() => {
    if (!selectedFilterTinh) {
      setPhuongXaOptions([]);
      return;
    }
    let active = true;
    setIsLoadingPhuongXa(true);
    fetch(`${API_BASE_URL}/co-so/ban-do/phuong-xa?tinh_thanh=${encodeURIComponent(selectedFilterTinh)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows = json?.success && Array.isArray(json.data) ? json.data : [];
        const mapped = rows
          .map((row: any) => ({
            phuong_xa: String(row.phuong_xa || row.ten_day_du || row.ten_phuong_xa || '').trim(),
            ten_phuong_xa: String(row.ten_phuong_xa || row.phuong_xa || '').trim(),
          }))
          .filter((w: { phuong_xa: string }) => w.phuong_xa);
        setPhuongXaOptions(mapped);
      })
      .catch(() => {
        if (active) setPhuongXaOptions([]);
      })
      .finally(() => {
        if (active) setIsLoadingPhuongXa(false);
      });
    return () => {
      active = false;
    };
  }, [selectedFilterTinh]);

  // Nạp danh sách Phường/Xã theo Tỉnh/Thành phố đã chọn ở tab "Cơ sở chưa có" (sp_LayPhuongXaTheoTinh)
  useEffect(() => {
    const tinh = newFacility.tinh_thanh;
    if (!tinh) {
      setNewPhuongXaOptions([]);
      return;
    }
    let active = true;
    setIsLoadingNewPhuongXa(true);
    fetch(`${API_BASE_URL}/co-so/ban-do/phuong-xa?tinh_thanh=${encodeURIComponent(tinh)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows = json?.success && Array.isArray(json.data) ? json.data : [];
        const mapped = rows
          .map((row: any) => ({
            phuong_xa: String(row.phuong_xa || row.ten_day_du || row.ten_phuong_xa || '').trim(),
            ten_phuong_xa: String(row.ten_phuong_xa || row.phuong_xa || '').trim(),
          }))
          .filter((w: { phuong_xa: string }) => w.phuong_xa);
        setNewPhuongXaOptions(mapped);
      })
      .catch(() => {
        if (active) setNewPhuongXaOptions([]);
      })
      .finally(() => {
        if (active) setIsLoadingNewPhuongXa(false);
      });
    return () => {
      active = false;
    };
  }, [newFacility.tinh_thanh]);

  const unlinkedBySport = useMemo(() => {
    const sportNorm = selectedExistingSport === 'ALL' ? '' : normalizeText(selectedExistingSport);
    return sportNorm
      ? unlinkedList.filter((cs) => normalizeText(cs.loai_san_chinh || 'Bóng Đá') === sportNorm)
      : unlinkedList;
  }, [unlinkedList, selectedExistingSport]);

  const provinceOptionsWithCount = useMemo(() => {
    return tinhList.map((tinh) => ({
      tinh,
      count: unlinkedBySport.filter((cs) => matchesProvince(cs, tinh)).length,
    }));
  }, [tinhList, unlinkedBySport]);

  const wardOptionsWithCount = useMemo(() => {
    if (!selectedFilterTinh) return [];
    const inProvince = unlinkedBySport.filter((cs) => matchesProvince(cs, selectedFilterTinh));
    return phuongXaOptions
      .map((w) => ({
        ...w,
        count: inProvince.filter((cs) => matchesWard(cs, w.phuong_xa, w.ten_phuong_xa)).length,
      }))
      .sort((a, b) => b.count - a.count || a.phuong_xa.localeCompare(b.phuong_xa, 'vi'));
  }, [selectedFilterTinh, phuongXaOptions, unlinkedBySport]);

  const filteredFacilities = useMemo(() => {
    if (!selectedFilterTinh || !selectedFilterPhuongXa) return [];
    const selectedWardObj = phuongXaOptions.find((w) => w.phuong_xa === selectedFilterPhuongXa);
    return unlinkedBySport.filter(
      (cs) =>
        matchesProvince(cs, selectedFilterTinh) &&
        matchesWard(cs, selectedFilterPhuongXa, selectedWardObj?.ten_phuong_xa)
    );
  }, [unlinkedBySport, selectedFilterTinh, selectedFilterPhuongXa, phuongXaOptions]);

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
      setFacilityMode('EXISTING');
      setForm((prev) => ({
        ...prev,
        ma_co_so: coSoId,
        ghi_chu_xac_minh: prev.ghi_chu_xac_minh || ''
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
            if (cs.tinh_thanh) setSelectedFilterTinh(String(cs.tinh_thanh));
            if (cs.quan_huyen) setSelectedFilterPhuongXa(String(cs.quan_huyen));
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
  }, [router.isReady, router.query.co_so_id, router.query.ten_co_so, router.query.dia_chi, router.query.goi, router.query.yeu_cau_id]);

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus(null);
    if (!loggedInUser?.id || !authToken) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng đăng nhập tài khoản trước khi đăng ký phần mềm Chủ sân.' });
      return;
    }
    const selectedPackage = packages.find((pkg) => pkg.ma_goi === selectedGoiCode);
    if (!selectedPackage) {
      setSubmitStatus({ type: 'error', message: 'Không tìm thấy gói dịch vụ trên dữ liệu máy chủ. Vui lòng tải lại trang.' });
      return;
    }
    if (selectedAction === 'TRIAL' && selectedPackage.ma_goi !== 'GOI_2_TIEU_CHUAN') {
      setSubmitStatus({ type: 'error', message: 'Chỉ Gói 2 mới có chương trình dùng thử 30 ngày.' });
      return;
    }
    if (facilityMode === 'EXISTING' && !form.ma_co_so) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng chọn cơ sở đã có trên hệ thống hoặc chuyển sang gửi thông tin cơ sở mới.' });
      return;
    }
    if (facilityMode === 'NEW' && (!newFacility.ten_co_so.trim() || !newFacility.dia_chi.trim() || !newFacility.tinh_thanh.trim())) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng nhập tên cơ sở, địa chỉ và tỉnh/thành.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const isTrial = selectedAction === 'TRIAL';
      const endpoint = facilityMode === 'NEW'
        ? `${API_BASE_URL}/co-so/yeu-cau-co-so-moi`
        : isTrial
          ? `${API_BASE_URL}/co-so/yeu-cau-chu-san`
          : `${API_BASE_URL}/co-so/dang-ky-goi/tao-qr`;
      const body = facilityMode === 'NEW'
        ? {
          ...newFacility,
          ho_ten: form.ho_ten,
          so_dien_thoai: form.so_dien_thoai,
          ma_goi_dich_vu: selectedPackage.id,
          la_dung_thu: isTrial,
          ghi_chu_xac_minh: form.ghi_chu_xac_minh
        }
        : isTrial
          ? {
            ma_co_so: Number(form.ma_co_so),
            ho_ten: form.ho_ten,
            so_dien_thoai: form.so_dien_thoai,
            email: loggedInUser.email || form.email,
            ghi_chu_xac_minh: form.ghi_chu_xac_minh,
            ma_goi_dich_vu: selectedPackage.id,
            la_dung_thu: true
          }
          : {
            ma_co_so: Number(form.ma_co_so),
            ma_yeu_cau_chu_san: router.query.yeu_cau_id ? Number(router.query.yeu_cau_id) : undefined,
            ma_goi_dich_vu: selectedPackage.id,
            so_thang: 1,
            ho_ten: form.ho_ten,
            so_dien_thoai: form.so_dien_thoai,
            ghi_chu_xac_minh: form.ghi_chu_xac_minh
          };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Không thể gửi thông tin đăng ký.');
      }
      if (facilityMode === 'EXISTING' && !isTrial) {
        setPaymentQrDataUrl('');
        setPaymentQrError('');
        setPaymentData(json.data);
        setPaymentPaid(String(json.data.status || '').toUpperCase() === 'PAID');
        setPaymentError('');
        setIsPaymentModalOpen(true);
        setSubmitStatus({
          type: 'success',
          message: 'Đã tạo đơn thanh toán. Thanh toán qua PayOS; sau đó Admin sẽ duyệt và gửi tài khoản qua Gmail.'
        });
      } else {
        setSubmitStatus({
          type: 'success',
          message: facilityMode === 'NEW'
            ? (isTrial
              ? 'Đã gửi thông tin cơ sở mới để Admin duyệt. Sau khi duyệt, yêu cầu dùng thử Gói 2 sẽ chuyển sang bước cấp tài khoản.'
              : 'Đã gửi thông tin cơ sở mới để Admin duyệt. Khi được duyệt, bạn sẽ nhận email để quay lại chọn gói và thanh toán.')
            : 'Đã gửi yêu cầu dùng thử Gói 2. Sau khi Admin duyệt, tài khoản sẽ được gửi đến Gmail của bạn.'
        });
      }
    } catch (error: unknown) {
      setSubmitStatus({
        type: 'error',
        message: error instanceof Error ? error.message : 'Lỗi kết nối máy chủ.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!authToken || !router.isReady || paymentPaid) return;
    const orderCode = paymentData?.orderCode || (router.query.pkg_paid ? Number(router.query.pkg_paid) : null);
    if (!orderCode) return;

    let active = true;
    const checkPayment = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/co-so/dang-ky-goi/kiem-tra/${orderCode}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Không thể kiểm tra trạng thái thanh toán.');
        }
        if (active && result.isPaid) {
          setPaymentPaid(true);
          setPaymentError('');
          setSubmitStatus({
            type: 'success',
            message: 'Đã xác nhận thanh toán PayOS. Yêu cầu đang chờ Admin cấp tài khoản qua Gmail.'
          });
        }
      } catch (error: unknown) {
        if (active) setPaymentError(error instanceof Error ? error.message : 'Không thể kiểm tra trạng thái thanh toán.');
      }
    };

    checkPayment();
    const timer = window.setInterval(checkPayment, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [authToken, paymentData?.orderCode, paymentPaid, router.isReady, router.query.pkg_paid]);

  useEffect(() => {
    if (!paymentData?.bin || !paymentData.accountNumber) return;

    let active = true;
    new VietQR().genQRCodeBase64({
      bank: paymentData.bin,
      accountNumber: paymentData.accountNumber,
      accountName: paymentData.accountName || '',
      amount: String(Math.round(paymentData.amount)),
      memo: paymentData.description,
      media: 'png'
    }).then((result) => {
      const image = result?.data?.data?.qrDataURL;
      if (result?.data?.code !== '00' || !image) {
        throw new Error(result?.data?.desc || 'Không thể tạo ảnh mã QR thanh toán.');
      }
      if (active) setPaymentQrDataUrl(image);
    }).catch((error: unknown) => {
      if (active) {
        setPaymentQrError(error instanceof Error ? error.message : 'Không thể tạo ảnh mã QR thanh toán.');
      }
    });

    return () => {
      active = false;
    };
  }, [paymentData?.accountName, paymentData?.accountNumber, paymentData?.amount, paymentData?.bin, paymentData?.description]);

  const handleManualCheckPackagePayment = async () => {
    if (!paymentData?.orderCode || !authToken) return;
    setIsCheckingPayment(true);
    setPaymentError('');
    try {
      const response = await fetch(`${API_BASE_URL}/co-so/dang-ky-goi/kiem-tra/${paymentData.orderCode}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể kiểm tra trạng thái thanh toán.');
      }
      if (result.isPaid) {
        setPaymentPaid(true);
        setSubmitStatus({
          type: 'success',
          message: 'Đã xác nhận thanh toán PayOS. Yêu cầu đang chờ Admin cấp tài khoản qua Gmail.'
        });
      } else {
        setPaymentError('PayOS chưa ghi nhận khoản tiền này. Vui lòng chuyển khoản đúng số tiền và thử kiểm tra lại.');
      }
    } catch (error: unknown) {
      setPaymentError(error instanceof Error ? error.message : 'Không thể kiểm tra trạng thái thanh toán.');
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const isAlreadyChuSan =
    (loggedInUser?.vai_tro || '').toUpperCase() === 'CHU_SAN' ||
    (loggedInUser?.vai_tro || '').toUpperCase() === 'ADMIN' ||
    loggedInUser?.MaVaiTro === 4 ||
    loggedInUser?.MaVaiTro === 1;
  const selectedPackage = packages.find((pkg) => pkg.ma_goi === selectedGoiCode);
  const selectedPackageNumber = selectedPackage?.ma_goi.match(/^GOI_(\d+)_/)?.[1];
  const isTrialAction = selectedAction === 'TRIAL';
  const scrollToRegistration = () => trialSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const coreFeatures = [
    {
      icon: <LayoutDashboard className="w-6 h-6 text-emerald-400" />,
      title: 'Dashboard Chủ Sân Chuyên Biệt',
      desc: 'Quản lý tập trung toàn bộ cơ sở, danh sách sân con, đơn giá từng khung giờ và cấu hình giờ mở/đóng cửa mỗi ngày.'
    },
    {
      icon: <Clock className="w-6 h-6 text-cyan-400" />,
      title: 'Đặt Sân Real-time & Chống Trùng Lịch',
      desc: 'Khách tự xem ca trống theo thời gian thực trên web/bản đồ 34 tỉnh, thành phố. Hệ thống tự khóa giữ chỗ 2 tiếng qua Socket, loại bỏ trùng ca.'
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
      sport247: 'Hiển thị trực tiếp trên Bản đồ 34 tỉnh, thành phố & trang Đặt sân Sport247 miễn phí'
    }
  ];


  return {
    packages,
    setPackages,
    isLoadingPackages,
    setIsLoadingPackages,
    packagesError,
    setPackagesError,
    loggedInUser,
    setLoggedInUser,
    authToken,
    setAuthToken,
    selectedCoSo,
    setSelectedCoSo,
    unlinkedList,
    setUnlinkedList,
    loaiSanList,
    setLoaiSanList,
    tinhList,
    setTinhList,
    selectedExistingSport,
    setSelectedExistingSport,
    selectedFilterTinh,
    setSelectedFilterTinh,
    selectedFilterPhuongXa,
    setSelectedFilterPhuongXa,
    phuongXaOptions,
    setPhuongXaOptions,
    isLoadingPhuongXa,
    setIsLoadingPhuongXa,
    openCascadeDropdown,
    setOpenCascadeDropdown,
    facilityPickerRef,
    newPhuongXaOptions,
    setNewPhuongXaOptions,
    isLoadingNewPhuongXa,
    setIsLoadingNewPhuongXa,
    openNewLocationDropdown,
    setOpenNewLocationDropdown,
    newLocationPickerRef,
    trialSectionRef,
    selectedGoiCode,
    setSelectedGoiCode,
    selectedAction,
    setSelectedAction,
    facilityMode,
    setFacilityMode,
    paymentData,
    setPaymentData,
    paymentPaid,
    setPaymentPaid,
    paymentError,
    setPaymentError,
    paymentQrDataUrl,
    setPaymentQrDataUrl,
    paymentQrError,
    setPaymentQrError,
    isPaymentModalOpen,
    setIsPaymentModalOpen,
    isCheckingPayment,
    setIsCheckingPayment,
    newFacility,
    setNewFacility,
    form,
    setForm,
    isSubmitting,
    setIsSubmitting,
    submitStatus,
    setSubmitStatus,
    normalizeText,
    matchesProvince,
    matchesWard,
    unlinkedBySport,
    provinceOptionsWithCount,
    wardOptionsWithCount,
    filteredFacilities,
    handleSubmitRegistration,
    handleManualCheckPackagePayment,
    isAlreadyChuSan,
    selectedPackage,
    selectedPackageNumber,
    isTrialAction,
    scrollToRegistration,
    coreFeatures,
    comparisonRows,
    router,
    isDarkMode,
  };
}

export type PhanMemPageCtx = ReturnType<typeof usePhanMemPage>;
