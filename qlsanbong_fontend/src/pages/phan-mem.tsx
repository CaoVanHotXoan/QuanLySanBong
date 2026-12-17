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

export default function PhanMemPage() {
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
                theo dõi <strong>báo cáo doanh thu minh bạch</strong> và kéo thêm khách mới mỗi ngày từ Bản đồ 34 tỉnh, thành phố.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#bang-gia"
                  className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black inline-flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition-all"
                >
                  <span>Xem Bảng Giá 3 Gói</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGoiCode('GOI_2_TIEU_CHUAN');
                    setSelectedAction('TRIAL');
                    scrollToRegistration();
                  }}
                  className={`px-6 py-3 rounded-2xl border text-sm font-black inline-flex items-center gap-2 transition-all ${
                    isDarkMode
                      ? 'bg-slate-900/90 border-slate-700 hover:border-emerald-500 text-white'
                      : 'bg-white border-slate-300 hover:border-emerald-500 text-slate-900'
                  }`}
                >
                  <Gift className="w-4 h-4 text-emerald-500" />
                  <span>Đăng Ký Dùng Thử 30 Ngày (Gói 2)</span>
                </button>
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

          {isLoadingPackages && <p className="text-center text-sm text-slate-400">Đang tải bảng giá từ hệ thống...</p>}
          {packagesError && (
            <p className="text-center text-sm text-rose-500" role="alert">
              Không thể hiển thị giá gói từ máy chủ: {packagesError}
            </p>
          )}
          {!isLoadingPackages && !packagesError && packages.length === 0 && (
            <p className="text-center text-sm text-slate-400">Hiện chưa có gói dịch vụ nào được mở bán.</p>
          )}
          {!isLoadingPackages && !packagesError && packages.length > 0 && (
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
                    <div className={pkg.ma_goi === 'GOI_2_TIEU_CHUAN' ? 'grid grid-cols-1 gap-2' : ''}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGoiCode(pkg.ma_goi);
                          setSelectedAction('PURCHASE');
                          scrollToRegistration();
                        }}
                        className={`w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isPopular
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25'
                            : isDarkMode
                              ? 'bg-slate-800 hover:bg-emerald-600 text-white'
                              : 'bg-slate-900 hover:bg-emerald-600 text-white'
                        }`}
                      >
                        <span>Mua {pkg.ten_goi}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      {pkg.ma_goi === 'GOI_2_TIEU_CHUAN' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGoiCode(pkg.ma_goi);
                            setSelectedAction('TRIAL');
                            scrollToRegistration();
                          }}
                          className="w-full py-3 rounded-2xl border border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10 font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <Gift className="w-4 h-4" />
                          <span>Dùng thử 30 ngày</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}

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

        {/* 5. FORM MUA GÓI / ĐĂNG KÝ DÙNG THỬ CHỦ SÂN */}
        <section id="dang-ky-dung-thu" ref={trialSectionRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-28">
          <div className={`rounded-3xl border p-6 sm:p-8 shadow-2xl ${
            isDarkMode ? 'bg-slate-900/95 border-emerald-500/40' : 'bg-white border-emerald-200'
          }`}>
            <div className="mb-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 text-[11px] font-black">
                  <Building2 className="w-3.5 h-3.5" /> DÀNH CHO CHỦ SÂN / ĐỐI TÁC
                </span>
                {isTrialAction ? (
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
                {isTrialAction
                  ? 'Đăng Ký Dùng Thử Gói 2 Trong 30 Ngày'
                  : 'Chọn gói và thanh toán PayOS'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isTrialAction ? (
                  <>Sau khi Admin duyệt yêu cầu, hệ thống sẽ tạo tài khoản Chủ sân và gửi thông tin đăng nhập đến Gmail. Gói dùng thử là <strong className="text-emerald-400">Gói 2 - Tiêu Chuẩn, miễn phí 30 ngày</strong>.</>
                ) : (
                  <>Đơn thanh toán được tạo theo giá hiện hành từ máy chủ. Sau khi PayOS xác nhận, Admin sẽ duyệt và gửi tài khoản đến Gmail. Gói đã chọn: <strong className="text-emerald-400">{selectedPackage?.ten_goi || '—'}</strong> ({Number(selectedPackage?.gia_thang || 0).toLocaleString('vi-VN')} đ/tháng).</>
                )}
              </p>
            </div>

            {selectedCoSo && facilityMode === 'EXISTING' && (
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

            {paymentData && (
              <div className={`p-4 rounded-2xl border mb-5 text-xs ${
                isDarkMode ? 'bg-slate-950 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
              }`}>
                <div className="font-black text-emerald-500">
                  {paymentPaid ? 'Đã xác nhận thanh toán PayOS' : 'Đơn thanh toán PayOS đang chờ'}
                </div>
                <div className="mt-1">Mã đơn: <strong>{paymentData.orderCode}</strong></div>
                <div>Số tiền: <strong>{Number(paymentData.amount || 0).toLocaleString('vi-VN')} đ</strong></div>
                <p className="mt-2 text-slate-400">
                  {paymentPaid
                    ? 'Yêu cầu đang chờ Admin duyệt và gửi tài khoản qua Gmail.'
                    : 'Hệ thống tự kiểm tra giao dịch PayOS. Bạn có thể mở lại mã QR bất cứ lúc nào.'}
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 font-black text-white hover:bg-emerald-500"
                >
                  {paymentPaid ? <CheckCircle2 className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
                  {paymentPaid ? 'Xem trạng thái đơn' : 'Mở mã QR thanh toán'}
                </button>
                {paymentError && <p className="mt-2 text-rose-500" role="alert">{paymentError}</p>}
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
                    Vui lòng đăng nhập tài khoản để đăng ký gói hoặc gửi thông tin cơ sở mới.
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
              <form onSubmit={handleSubmitRegistration} className="space-y-4 text-xs">
                {!router.query.yeu_cau_id && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFacilityMode('EXISTING')}
                      className={`rounded-xl border px-3 py-2.5 font-black ${
                        facilityMode === 'EXISTING'
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                          : isDarkMode ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      Cơ sở đã có
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFacilityMode('NEW');
                        setForm((prev) => ({ ...prev, ma_co_so: '' }));
                        setSelectedCoSo(null);
                      }}
                      className={`rounded-xl border px-3 py-2.5 font-black ${
                        facilityMode === 'NEW'
                          ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500'
                          : isDarkMode ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      Cơ sở chưa có
                    </button>
                  </div>
                )}

                {facilityMode === 'EXISTING' && !router.query.co_so_id && (
                  <div ref={facilityPickerRef} className="relative space-y-3">
                    <div>
                      <label className="block font-bold mb-1.5">Loại sân thể thao</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['ALL', ...loaiSanList].map((sport) => {
                          const isAll = sport === 'ALL';
                          const active = selectedExistingSport === sport;
                          return (
                            <button
                              key={sport}
                              type="button"
                              onClick={() => {
                                setSelectedExistingSport(sport);
                                if (!isAll && selectedCoSo && normalizeText(selectedCoSo.loai_san_chinh || 'Bóng Đá') !== normalizeText(sport)) {
                                  setSelectedCoSo(null);
                                  setForm((prev) => ({ ...prev, ma_co_so: '' }));
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                  : isDarkMode
                                    ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                                    : 'border-slate-300 bg-slate-50 text-slate-600 hover:border-slate-400'
                              }`}
                            >
                              {isAll ? 'Tất cả môn' : sport}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div ref={facilityPickerRef} className="relative">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold">Chọn cơ sở sân thể thao *</label>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {selectedFilterTinh && selectedFilterPhuongXa
                            ? `${filteredFacilities.length} cơ sở phù hợp`
                            : `${unlinkedBySport.length}/${unlinkedList.length} sân khả dụng`}
                        </span>
                      </div>

                      {/* 3 nút lọc tuần tự: 1. Tỉnh/Thành phố -> 2. Phường/Xã -> 3. Danh sách cơ sở */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {/* Nút 1: Lọc Tỉnh / Thành phố */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCascadeDropdown((prev) => (prev === 'tinh' ? null : 'tinh'))
                            }
                            className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              selectedFilterTinh
                                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
                                : isDarkMode
                                  ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200'
                                  : 'bg-slate-50 border-slate-300 hover:border-slate-400 text-slate-800'
                            }`}
                          >
                            <span className="truncate">
                              {selectedFilterTinh || '1. Chọn Tỉnh / Thành phố'}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 transition-transform ${
                                openCascadeDropdown === 'tinh' ? 'rotate-180 text-emerald-400' : 'text-slate-400'
                              }`}
                            />
                          </button>

                          {openCascadeDropdown === 'tinh' && (
                            <div
                              className={`absolute left-0 right-0 mt-1.5 rounded-2xl border shadow-2xl max-h-64 overflow-y-auto z-40 divide-y ${
                                isDarkMode
                                  ? 'bg-slate-900 border-slate-700 divide-slate-800'
                                  : 'bg-white border-slate-200 divide-slate-100'
                              }`}
                            >
                              {provinceOptionsWithCount.length === 0 ? (
                                <div className="p-3 text-center text-xs text-slate-400">
                                  Đang tải danh sách tỉnh/thành...
                                </div>
                              ) : (
                                provinceOptionsWithCount.map(({ tinh, count }) => {
                                  const isSelected = selectedFilterTinh === tinh;
                                  return (
                                    <button
                                      key={tinh}
                                      type="button"
                                      onClick={() => {
                                        setSelectedFilterTinh(tinh);
                                        setSelectedFilterPhuongXa('');
                                        setSelectedCoSo(null);
                                        setForm((prev) => ({ ...prev, ma_co_so: '' }));
                                        setOpenCascadeDropdown('phuong');
                                      }}
                                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                        isSelected
                                          ? isDarkMode
                                            ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                            : 'bg-emerald-50 text-emerald-700 font-bold'
                                          : isDarkMode
                                            ? 'hover:bg-slate-800 text-slate-200'
                                            : 'hover:bg-slate-50 text-slate-800'
                                      }`}
                                    >
                                      <span className="truncate">{tinh}</span>
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                        count > 0
                                          ? isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                                          : isDarkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'
                                      }`}>
                                        {count}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>

                        {/* Nút 2: Lọc Phường / Xã (chỉ mở sau khi đã chọn Tỉnh / Thành phố) */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={!selectedFilterTinh}
                            onClick={() =>
                              setOpenCascadeDropdown((prev) => (prev === 'phuong' ? null : 'phuong'))
                            }
                            title={!selectedFilterTinh ? 'Vui lòng chọn Tỉnh / Thành phố trước' : 'Chọn Phường / Xã'}
                            className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                              !selectedFilterTinh
                                ? isDarkMode
                                  ? 'bg-slate-950/40 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                                : selectedFilterPhuongXa
                                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400 cursor-pointer'
                                  : isDarkMode
                                    ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer'
                                    : 'bg-slate-50 border-slate-300 hover:border-slate-400 text-slate-800 cursor-pointer'
                            }`}
                          >
                            <span className="truncate">
                              {!selectedFilterTinh
                                ? '2. Chọn Tỉnh/TP trước'
                                : isLoadingPhuongXa
                                  ? 'Đang tải Phường/Xã...'
                                  : selectedFilterPhuongXa || '2. Chọn Phường / Xã'}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 transition-transform ${
                                openCascadeDropdown === 'phuong' ? 'rotate-180 text-emerald-400' : 'text-slate-400'
                              }`}
                            />
                          </button>

                          {openCascadeDropdown === 'phuong' && selectedFilterTinh && (
                            <div
                              className={`absolute left-0 right-0 mt-1.5 rounded-2xl border shadow-2xl max-h-64 overflow-y-auto z-40 divide-y ${
                                isDarkMode
                                  ? 'bg-slate-900 border-slate-700 divide-slate-800'
                                  : 'bg-white border-slate-200 divide-slate-100'
                              }`}
                            >
                              {isLoadingPhuongXa ? (
                                <div className="p-3 text-center text-xs text-slate-400">
                                  Đang tải danh sách phường/xã...
                                </div>
                              ) : wardOptionsWithCount.length === 0 ? (
                                <div className="p-3 text-center text-xs text-slate-400">
                                  Không có dữ liệu phường/xã cho tỉnh này.
                                </div>
                              ) : (
                                wardOptionsWithCount.map((w) => {
                                  const isSelected = selectedFilterPhuongXa === w.phuong_xa;
                                  return (
                                    <button
                                      key={w.phuong_xa}
                                      type="button"
                                      onClick={() => {
                                        setSelectedFilterPhuongXa(w.phuong_xa);
                                        setSelectedCoSo(null);
                                        setForm((prev) => ({ ...prev, ma_co_so: '' }));
                                        setOpenCascadeDropdown('co_so');
                                      }}
                                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                        isSelected
                                          ? isDarkMode
                                            ? 'bg-emerald-500/15 text-emerald-300 font-bold'
                                            : 'bg-emerald-50 text-emerald-700 font-bold'
                                          : isDarkMode
                                            ? 'hover:bg-slate-800 text-slate-200'
                                            : 'hover:bg-slate-50 text-slate-800'
                                      }`}
                                    >
                                      <span className="truncate">{w.phuong_xa}</span>
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                        w.count > 0
                                          ? isDarkMode ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
                                          : isDarkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'
                                      }`}>
                                        {w.count}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>

                        {/* Nút 3: Danh sách cơ sở tương ứng (chỉ mở sau khi đã chọn Phường / Xã) */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={!selectedFilterTinh || !selectedFilterPhuongXa}
                            onClick={() =>
                              setOpenCascadeDropdown((prev) => (prev === 'co_so' ? null : 'co_so'))
                            }
                            title={
                              !selectedFilterTinh || !selectedFilterPhuongXa
                                ? 'Vui lòng chọn Tỉnh/TP và Phường/Xã trước'
                                : 'Chọn cơ sở thể thao'
                            }
                            className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                              !selectedFilterTinh || !selectedFilterPhuongXa
                                ? isDarkMode
                                  ? 'bg-slate-950/40 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                                : selectedCoSo
                                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400 cursor-pointer'
                                  : isDarkMode
                                    ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer'
                                    : 'bg-slate-50 border-slate-300 hover:border-slate-400 text-slate-800 cursor-pointer'
                            }`}
                          >
                            <span className="truncate">
                              {!selectedFilterTinh || !selectedFilterPhuongXa
                                ? '3. Chọn Phường/Xã trước'
                                : selectedCoSo
                                  ? selectedCoSo.ten_co_so
                                  : `3. Danh sách cơ sở (${filteredFacilities.length})`}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 transition-transform ${
                                openCascadeDropdown === 'co_so' ? 'rotate-180 text-emerald-400' : 'text-slate-400'
                              }`}
                            />
                          </button>

                          {openCascadeDropdown === 'co_so' && selectedFilterTinh && selectedFilterPhuongXa && (
                            <div
                              className={`absolute left-0 sm:left-auto sm:right-0 sm:min-w-[340px] w-full mt-1.5 rounded-2xl border shadow-2xl max-h-64 overflow-y-auto z-40 divide-y ${
                                isDarkMode
                                  ? 'bg-slate-900 border-slate-700 divide-slate-800'
                                  : 'bg-white border-slate-200 divide-slate-100'
                              }`}
                            >
                              {filteredFacilities.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs">
                                  Không có cơ sở nào ở {selectedFilterPhuongXa}, {selectedFilterTinh}. Hãy chọn “Cơ sở chưa có” để gửi thông tin cho Admin.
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
                                        setOpenCascadeDropdown(null);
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
                                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                        isDarkMode ? 'bg-cyan-500/15 text-cyan-300' : 'bg-cyan-50 text-cyan-700'
                                      }`}>
                                        {cs.loai_san_chinh || 'Bóng Đá'}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {facilityMode === 'NEW' && (
                  <div className="space-y-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4">
                    <p className="font-black text-cyan-500">Thông tin cơ sở cần Admin duyệt</p>
                    <div>
                      <label className="block font-bold mb-1.5">Loại sân thể thao *</label>
                      <div className="flex flex-wrap gap-1.5">
                        {loaiSanList.map((sport) => {
                          const active = newFacility.loai_san_chinh === sport;
                          return (
                            <button
                              key={sport}
                              type="button"
                              onClick={() => setNewFacility((prev) => ({ ...prev, loai_san_chinh: sport }))}
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                                  : isDarkMode
                                    ? 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                                    : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                              }`}
                            >
                              {sport}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tên cơ sở *</label>
                      <input
                        required
                        value={newFacility.ten_co_so}
                        onChange={(e) => setNewFacility((prev) => ({ ...prev, ten_co_so: e.target.value }))}
                        placeholder="Tên sân / trung tâm thể thao"
                        className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Địa chỉ *</label>
                      <input
                        required
                        value={newFacility.dia_chi}
                        onChange={(e) => setNewFacility((prev) => ({ ...prev, dia_chi: e.target.value }))}
                        placeholder="Số nhà, đường, phường/xã"
                        className={`w-full px-3.5 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                      />
                    </div>
                    <div ref={newLocationPickerRef} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Nút 1: Lọc / chọn Tỉnh / Thành phố */}
                      <div className="relative">
                        <label className="block font-bold mb-1">Tỉnh / Thành phố *</label>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenNewLocationDropdown((prev) => (prev === 'tinh' ? null : 'tinh'))
                          }
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            newFacility.tinh_thanh
                              ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400'
                              : isDarkMode
                                ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200'
                                : 'bg-white border-slate-300 hover:border-slate-400 text-slate-800'
                          }`}
                        >
                          <span className="truncate">
                            {newFacility.tinh_thanh || '1. Chọn Tỉnh / Thành phố'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform ${
                              openNewLocationDropdown === 'tinh' ? 'rotate-180 text-cyan-400' : 'text-slate-400'
                            }`}
                          />
                        </button>

                        {openNewLocationDropdown === 'tinh' && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-2xl border shadow-2xl max-h-60 overflow-y-auto z-40 divide-y ${
                              isDarkMode
                                ? 'bg-slate-900 border-slate-700 divide-slate-800'
                                : 'bg-white border-slate-200 divide-slate-100'
                            }`}
                          >
                            {tinhList.length === 0 ? (
                              <div className="p-3 text-center text-xs text-slate-400">
                                Đang tải danh sách tỉnh/thành...
                              </div>
                            ) : (
                              tinhList.map((tinh) => {
                                const isSelected = newFacility.tinh_thanh === tinh;
                                return (
                                  <button
                                    key={tinh}
                                    type="button"
                                    onClick={() => {
                                      setNewFacility((prev) => ({
                                        ...prev,
                                        tinh_thanh: tinh,
                                        quan_huyen: '',
                                      }));
                                      setOpenNewLocationDropdown('phuong');
                                    }}
                                    className={`w-full text-left px-3 py-2 text-xs cursor-pointer transition-colors ${
                                      isSelected
                                        ? isDarkMode
                                          ? 'bg-cyan-500/15 text-cyan-300 font-bold'
                                          : 'bg-cyan-50 text-cyan-700 font-bold'
                                        : isDarkMode
                                          ? 'hover:bg-slate-800 text-slate-200'
                                          : 'hover:bg-slate-50 text-slate-800'
                                    }`}
                                  >
                                    {tinh}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>

                      {/* Nút 2: Lọc / chọn Phường / Xã (chỉ mở sau khi đã chọn Tỉnh / Thành phố) */}
                      <div className="relative">
                        <label className="block font-bold mb-1">Phường / Xã</label>
                        <button
                          type="button"
                          disabled={!newFacility.tinh_thanh}
                          onClick={() =>
                            setOpenNewLocationDropdown((prev) => (prev === 'phuong' ? null : 'phuong'))
                          }
                          title={!newFacility.tinh_thanh ? 'Vui lòng chọn Tỉnh / Thành phố trước' : 'Chọn Phường / Xã'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                            !newFacility.tinh_thanh
                              ? isDarkMode
                                ? 'bg-slate-950/40 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                                : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                              : newFacility.quan_huyen
                                ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400 cursor-pointer'
                                : isDarkMode
                                  ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer'
                                  : 'bg-white border-slate-300 hover:border-slate-400 text-slate-800 cursor-pointer'
                          }`}
                        >
                          <span className="truncate">
                            {!newFacility.tinh_thanh
                              ? '2. Chọn Tỉnh/TP trước'
                              : isLoadingNewPhuongXa
                                ? 'Đang tải Phường/Xã...'
                                : newFacility.quan_huyen || '2. Chọn Phường / Xã'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform ${
                              openNewLocationDropdown === 'phuong' ? 'rotate-180 text-cyan-400' : 'text-slate-400'
                            }`}
                          />
                        </button>

                        {openNewLocationDropdown === 'phuong' && newFacility.tinh_thanh && (
                          <div
                            className={`absolute left-0 right-0 mt-1.5 rounded-2xl border shadow-2xl max-h-60 overflow-y-auto z-40 divide-y ${
                              isDarkMode
                                ? 'bg-slate-900 border-slate-700 divide-slate-800'
                                : 'bg-white border-slate-200 divide-slate-100'
                            }`}
                          >
                            {isLoadingNewPhuongXa ? (
                              <div className="p-3 text-center text-xs text-slate-400">
                                Đang tải danh sách phường/xã...
                              </div>
                            ) : newPhuongXaOptions.length === 0 ? (
                              <div className="p-3 text-center text-xs text-slate-400">
                                Không có dữ liệu phường/xã cho tỉnh này.
                              </div>
                            ) : (
                              newPhuongXaOptions.map((w) => {
                                const isSelected = newFacility.quan_huyen === w.phuong_xa;
                                return (
                                  <button
                                    key={w.phuong_xa}
                                    type="button"
                                    onClick={() => {
                                      setNewFacility((prev) => ({ ...prev, quan_huyen: w.phuong_xa }));
                                      setOpenNewLocationDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 text-xs cursor-pointer transition-colors ${
                                      isSelected
                                        ? isDarkMode
                                          ? 'bg-cyan-500/15 text-cyan-300 font-bold'
                                          : 'bg-cyan-50 text-cyan-700 font-bold'
                                        : isDarkMode
                                          ? 'hover:bg-slate-800 text-slate-200'
                                          : 'hover:bg-slate-50 text-slate-800'
                                    }`}
                                  >
                                    {w.phuong_xa}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400">Sau khi Admin duyệt, bạn sẽ nhận email hướng dẫn mua gói hoặc tiếp tục xét duyệt dùng thử.</p>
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
                  <label className="block font-bold mb-1">Thông tin thêm (không bắt buộc)</label>
                  <textarea
                    rows={3}
                    value={form.ghi_chu_xac_minh}
                    onChange={(e) => setForm({ ...form, ghi_chu_xac_minh: e.target.value })}
                    placeholder="Thông tin giúp Admin xác minh cơ sở..."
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
                  {isTrialAction ? <Gift className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
                  <span>
                    {isSubmitting
                      ? 'Đang xử lý...'
                      : facilityMode === 'NEW'
                        ? 'Gửi thông tin cơ sở mới cho Admin'
                        : isTrialAction
                          ? 'Gửi yêu cầu dùng thử Gói 2'
                          : `Thanh Toán ${selectedPackageNumber ? `Gói ${selectedPackageNumber}` : selectedPackage?.ten_goi || 'Gói dịch vụ'}`}
                  </span>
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
                <MapPin className="w-4 h-4" /> Xem Bản Đồ 34 Tỉnh, Thành
              </Link>
            </div>
          </div>
        </section>
      </main>

      {paymentError && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-[150] flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-3 ${
            isDarkMode
              ? 'border-amber-500/40 bg-slate-900/95 text-amber-300'
              : 'border-amber-300 bg-white/95 text-amber-700'
          }`}
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div className="min-w-0 flex-1 text-xs font-semibold leading-relaxed">
            {paymentError}
          </div>
          <button
            type="button"
            onClick={() => setPaymentError('')}
            aria-label="Đóng thông báo"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-500/15 hover:text-current cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {paymentData && isPaymentModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsPaymentModalOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="package-payment-title"
            className={`relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-7 ${
              isDarkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <button
              type="button"
              aria-label="Đóng cửa sổ thanh toán"
              onClick={() => setIsPaymentModalOpen(false)}
              className={`absolute right-4 top-4 rounded-xl p-2 ${
                isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 pr-10">
              <h2 id="package-payment-title" className="text-xl font-black sm:text-2xl">
                {paymentPaid ? 'Đã nhận thanh toán' : 'Thanh toán gói phần mềm'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {paymentPaid
                  ? 'PayOS đã xác nhận khoản tiền. Yêu cầu của bạn đang chờ Admin cấp tài khoản.'
                  : 'Quét mã QR để thanh toán. Hệ thống sẽ tự kiểm tra và cập nhật khi PayOS xác nhận tiền.'}
              </p>
            </div>

            {paymentPaid ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <p className="mt-3 font-black text-emerald-500">Thanh toán thành công</p>
                <p className="mt-1 text-sm text-slate-400">Admin sẽ duyệt yêu cầu và gửi thông tin tài khoản đến Gmail.</p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className={`flex flex-col items-center rounded-2xl border p-4 ${
                  isDarkMode ? 'border-slate-700 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
                }`}>
                  {paymentQrDataUrl ? (
                    <>
                      <div className="rounded-2xl bg-white p-2 shadow-lg">
                        <Image
                          src={paymentQrDataUrl}
                          alt={`Mã QR thanh toán ${paymentData.ten_goi}`}
                          width={224}
                          height={224}
                          unoptimized
                          className="h-auto w-56 max-w-full"
                        />
                      </div>
                      <a
                        href={paymentQrDataUrl}
                        download={`Sport247_PayOS_${paymentData.orderCode}.png`}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 px-4 py-2.5 text-sm font-bold text-emerald-500 hover:bg-emerald-500/10"
                      >
                        <Download className="h-4 w-4" /> Tải ảnh mã QR
                      </a>
                    </>
                  ) : (
                    <div className="flex min-h-56 w-full flex-col items-center justify-center gap-3 text-center text-sm text-amber-500">
                      <QrCode className="h-10 w-10" />
                      <span>{paymentQrError || (!paymentData.bin || !paymentData.accountNumber
                        ? 'PayOS không trả về đủ thông tin để dựng mã QR.'
                        : 'Đang tạo ảnh mã QR...')}</span>
                      {paymentData.checkoutUrl && (
                        <a
                          href={paymentData.checkoutUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500"
                        >
                          Mở trang thanh toán PayOS
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className={`rounded-2xl border p-4 text-sm ${
                    isDarkMode ? 'border-slate-700 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
                  }`}>
                    <div className="flex justify-between gap-3 border-b border-slate-500/15 pb-2">
                      <span className="text-slate-400">Gói:</span>
                      <strong className="text-right">{paymentData.ten_goi}</strong>
                    </div>
                    <div className="flex justify-between gap-3 py-2">
                      <span className="text-slate-400">Cơ sở:</span>
                      <strong className="text-right">{paymentData.ten_co_so}</strong>
                    </div>
                    <div className="flex justify-between gap-3 py-2">
                      <span className="text-slate-400">Mã ngân hàng (BIN):</span>
                      <strong className="text-right">{paymentData.bin || 'Theo thông tin QR PayOS'}</strong>
                    </div>
                    {paymentData.accountNumber && (
                      <div className="flex justify-between gap-3 py-2">
                        <span className="text-slate-400">Số tài khoản:</span>
                        <strong className="text-right">{paymentData.accountNumber}</strong>
                      </div>
                    )}
                    {paymentData.accountName && (
                      <div className="flex justify-between gap-3 py-2">
                        <span className="text-slate-400">Chủ tài khoản:</span>
                        <strong className="text-right">{paymentData.accountName}</strong>
                      </div>
                    )}
                    <div className="flex justify-between gap-3 border-t border-slate-500/15 pt-3">
                      <span className="text-slate-400">Số tiền:</span>
                      <strong className="text-right text-lg text-emerald-500">
                        {Number(paymentData.amount).toLocaleString('vi-VN')} đ
                      </strong>
                    </div>
                    <div className="mt-3 border-t border-slate-500/15 pt-3">
                      <span className="text-slate-400">Nội dung chuyển khoản</span>
                      <strong className="mt-1 block break-all font-mono text-amber-500">{paymentData.description}</strong>
                    </div>
                    <div className="mt-3 text-xs text-slate-400">
                      Mã đơn: <strong className="text-current">{paymentData.orderCode}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleManualCheckPackagePayment}
                    disabled={isCheckingPayment}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isCheckingPayment ? 'animate-spin' : ''}`} />
                    {isCheckingPayment ? 'Đang kiểm tra PayOS...' : 'Tôi đã chuyển khoản'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      <Footer />
    </div>
  );
}
