import React, { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import {
  X,
  Star,
  MessageSquare,
  CornerDownRight,
  Trash2,
  Edit2,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Video,
} from "lucide-react";

interface ReviewMediaItem {
  url: string;
  type: "image" | "video";
}

interface ReviewItem {
  id: number;
  ma_co_so: number;
  ma_nguoi_dung: number;
  binh_luan_cha_id: number | null;
  ma_don_dat?: number | null;
  so_sao: number | null;
  noi_dung: string;
  media_urls?: string | null;
  media_list?: ReviewMediaItem[];
  ngay_tao: string;
  trang_thai: boolean;
  ho_ten: string;
  anh_dai_dien: string | null;
  vai_tro: string;
  tra_loi_cho_ho_ten?: string | null;
  tra_loi?: ReviewItem[];
}

interface FacilityStats {
  ma_co_so: number;
  ten_co_so: string;
  dia_chi: string;
  quan_huyen?: string | null;
  tinh_thanh?: string | null;
  so_dien_thoai?: string | null;
  hinh_anh: string | null;
  trang_thai: boolean;
  gio_mo_cua?: string | null;
  gio_dong_cua?: string | null;
  tien_ich?: string | null;
  mo_ta?: string | null;
  loai_san_chinh?: string | null;
  so_san_hoat_dong: number;
  diem_trung_binh: number;
  tong_danh_gia: number;
  sao_5: number;
  sao_4: number;
  sao_3: number;
  sao_2: number;
  sao_1: number;
}

interface FacilityDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  coSoId: number | null;
  reviewDonId?: number | null;
  isDarkMode?: boolean;
}

interface ReviewUser {
  id: number;
  ho_ten?: string;
  hoTen?: string;
  vai_tro?: string;
  MaVaiTro?: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

// Chọn biểu tượng hiển thị theo môn thể thao chính của cơ sở.
const getSportVisual = (coSoData?: FacilityStats | null) => {
  const loai = (coSoData?.loai_san_chinh || "").toLowerCase().replace(/[đĐ]/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const tenCoSo = (coSoData?.ten_co_so || "").toLowerCase().replace(/[đĐ]/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const text = `${loai} ${tenCoSo}`;

  if (text.includes("pickleball")) {
    return {
      icon: "🏓",
      gradient: "from-amber-500 to-yellow-400 text-slate-950",
      tagBg: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    };
  }
  if (text.includes("bong da") || text.includes("san 5") || text.includes("san 7") || text.includes("futsal") || text.includes("soccer")) {
    return {
      icon: "⚽",
      gradient: "from-emerald-500 to-teal-400 text-slate-950",
      tagBg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    };
  }
  if (text.includes("cau long") || text.includes("badminton")) {
    return {
      icon: "🏸",
      gradient: "from-teal-500 to-emerald-400 text-slate-950",
      tagBg: "bg-teal-500/15 border-teal-500/30 text-teal-400",
    };
  }
  if (text.includes("quan vot") || text.includes("tennis")) {
    return {
      icon: "🎾",
      gradient: "from-lime-500 to-green-400 text-slate-950",
      tagBg: "bg-lime-500/15 border-lime-500/30 text-lime-400",
    };
  }
  if (text.includes("bong ro") || text.includes("basketball")) {
    return {
      icon: "🏀",
      gradient: "from-orange-500 to-amber-400 text-slate-950",
      tagBg: "bg-orange-500/15 border-orange-500/30 text-orange-400",
    };
  }
  if (text.includes("bong chuyen") || text.includes("volleyball")) {
    return {
      icon: "🏐",
      gradient: "from-sky-500 to-blue-400 text-slate-950",
      tagBg: "bg-sky-500/15 border-sky-500/30 text-sky-400",
    };
  }
  if (text.includes("bong ban") || text.includes("table tennis") || text.includes("ping pong")) {
    return {
      icon: "🏓",
      gradient: "from-rose-500 to-pink-400 text-slate-950",
      tagBg: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    };
  }

  return {
    icon: "🏟️",
    gradient: "from-emerald-500 to-teal-400 text-slate-950",
    tagBg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
  };
};

export default function FacilityDetailModal({
  isOpen,
  onClose,
  coSoId,
  reviewDonId = null,
  isDarkMode = true,
}: FacilityDetailModalProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [coSoData, setCoSoData] = useState<FacilityStats | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [totalReviewsCount, setTotalReviewsCount] = useState<number>(0);

  // Ref container để giữ nguyên vị trí cuộn màn hình khi thêm / trả lời / xóa / sửa bình luận
  const modalScrollRef = useRef<HTMLDivElement>(null);
  const reviewFormRef = useRef<HTMLDivElement>(null);

  // Current logged in user
  const [currentUser, setCurrentUser] = useState<ReviewUser | null>(null);

  // New review form states
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [commentInput, setCommentInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState<boolean>(false);
  const [pendingMedia, setPendingMedia] = useState<Array<{ id: string; file: File; previewUrl: string; type: "image" | "video" }>>([]);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error" | ""; text: string }>({
    type: "",
    text: "",
  });

  // Reply state
  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyInput, setReplyInput] = useState<string>("");
  const [isSubmittingReply, setIsSubmittingReply] = useState<boolean>(false);

  // State xác nhận xóa bình luận dạng Modal (thay thế window.confirm mặc định của trình duyệt)
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const [isDeletingComment, setIsDeletingComment] = useState<boolean>(false);

  // State chỉnh sửa bình luận / câu trả lời
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editContentInput, setEditContentInput] = useState<string>("");
  const [editRatingInput, setEditRatingInput] = useState<number>(5);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);

  // State ẩn / hiện câu trả lời (mặc định các câu trả lời bị ẩn, chỉ khi bấm "Xem ... câu trả lời" mới hiện)
  const [expandedCommentIds, setExpandedCommentIds] = useState<Record<number, boolean>>({});

  const toggleReplies = (commentId: number) => {
    setExpandedCommentIds((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  // Tính tổng số câu trả lời con cháu của một bình luận
  const countTotalReplies = (item: ReviewItem): number => {
    if (!item.tra_loi || item.tra_loi.length === 0) return 0;
    return item.tra_loi.reduce((acc, curr) => acc + 1 + countTotalReplies(curr), 0);
  };

  // Tìm ID của bình luận gốc chứa targetId để tự động mở rộng khi gửi trả lời thành công
  const findRootCommentId = (comments: ReviewItem[], targetId: number): number | null => {
    for (const c of comments) {
      if (c.id === targetId) return c.id;
      const hasChild = (item: ReviewItem): boolean => {
        if (!item.tra_loi) return false;
        for (const ch of item.tra_loi) {
          if (ch.id === targetId || hasChild(ch)) return true;
        }
        return false;
      };
      if (hasChild(c)) return c.id;
    }
    return null;
  };

  // Sync current user from localStorage
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedAuth = localStorage.getItem("auth_user") || localStorage.getItem("soccer_current_user");
        setCurrentUser(savedAuth ? JSON.parse(savedAuth) as ReviewUser : null);
      } catch {
        setCurrentUser(null);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Tải lại đánh giá mà không làm mất vị trí cuộn của modal.
  const fetchFacilityReviews = async (facilityId: number, silent: boolean = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setCoSoData(null);
        setReviews([]);
        setReplyingToId(null);
        setReplyInput("");
        setFeedbackMsg({ type: "", text: "" });
        setExpandedCommentIds({});
      }
      const res = await fetch(`${API_BASE_URL}/reviews/co-so/${facilityId}`);
      const json = await res.json();
      if (json.success && json.data) {
        setCoSoData(json.data.co_so);
        setReviews(json.data.danh_sach || []);
        setTotalReviewsCount(json.data.tong_binh_luan || 0);
      } else {
        setFeedbackMsg({ type: "error", text: json.message || "Không thể tải thông tin cơ sở." });
      }
    } catch (err) {
      console.error("Lỗi tải chi tiết cơ sở & đánh giá:", err);
      setFeedbackMsg({ type: "error", text: "Không thể kết nối để tải thông tin cơ sở." });
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen && coSoId) {
      void Promise.resolve().then(() => fetchFacilityReviews(coSoId));
    }
  }, [isOpen, coSoId]);

  // Lắng nghe cập nhật đánh giá / trả lời real-time cho cơ sở đang mở
  useEffect(() => {
    if (!isOpen || !coSoId) return;
    const socket = io(SOCKET_URL);
    const handleReviewUpdated = (payload?: { ma_co_so?: number | null }) => {
      if (payload?.ma_co_so && Number(payload.ma_co_so) !== Number(coSoId)) return;
      const savedScroll = modalScrollRef.current?.scrollTop;
      void fetchFacilityReviews(coSoId, true).then(() => {
        if (modalScrollRef.current && savedScroll !== undefined) {
          modalScrollRef.current.scrollTop = savedScroll;
        }
      });
    };
    socket.on("facility_review_updated", handleReviewUpdated);
    return () => {
      socket.off("facility_review_updated", handleReviewUpdated);
      socket.disconnect();
    };
  }, [isOpen, coSoId]);

  const existingOrderReview =
    reviewDonId && reviews.length > 0
      ? reviews.find(
          (r) => r.binh_luan_cha_id === null && Number(r.ma_don_dat) === Number(reviewDonId)
        ) || null
      : null;

  useEffect(() => {
    if (!isOpen || loading || !reviewDonId) return;
    if (existingOrderReview) {
      setRatingInput(existingOrderReview.so_sao || 5);
      setCommentInput(existingOrderReview.noi_dung || "");
    } else {
      setRatingInput(5);
      setCommentInput("");
    }
    const timer = setTimeout(() => {
      reviewFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 180);
    return () => clearTimeout(timer);
  }, [isOpen, loading, reviewDonId, existingOrderReview?.id]);

  if (!isOpen || !coSoId) return null;

  const compressImageIfNeeded = (file: File): Promise<File> =>
    new Promise((resolve) => {
      if (!file.type.startsWith("image/") || file.size <= 450 * 1024) {
        resolve(file);
        return;
      }
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
            } else {
              resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
            }
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });

  const handleSelectMediaFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    let currentImages = pendingMedia.filter((m) => m.type === "image").length;
    let currentVideos = pendingMedia.filter((m) => m.type === "video").length;
    const added: Array<{ id: string; file: File; previewUrl: string; type: "image" | "video" }> = [];

    for (const file of files) {
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      if (!isImage && !isVideo) {
        setFeedbackMsg({ type: "error", text: "Chỉ hỗ trợ file ảnh hoặc video (mp4, webm, mov)." });
        continue;
      }
      if (isImage) {
        if (currentImages >= 3) {
          setFeedbackMsg({ type: "error", text: "Tối đa 3 ảnh cho mỗi đánh giá." });
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setFeedbackMsg({ type: "error", text: `Ảnh "${file.name}" vượt quá 5MB.` });
          continue;
        }
        currentImages++;
        added.push({
          id: `${Date.now()}_${Math.random()}`,
          file,
          previewUrl: URL.createObjectURL(file),
          type: "image",
        });
      } else if (isVideo) {
        if (currentVideos >= 1) {
          setFeedbackMsg({ type: "error", text: "Tối đa 1 video ngắn cho mỗi đánh giá." });
          continue;
        }
        if (file.size > 20 * 1024 * 1024) {
          setFeedbackMsg({ type: "error", text: `Video "${file.name}" vượt quá 20MB.` });
          continue;
        }
        currentVideos++;
        added.push({
          id: `${Date.now()}_${Math.random()}`,
          file,
          previewUrl: URL.createObjectURL(file),
          type: "video",
        });
      }
    }

    if (added.length > 0) {
      setPendingMedia((prev) => [...prev, ...added].slice(0, 4));
    }
  };

  const removePendingMedia = (id: string) => {
    setPendingMedia((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.id !== id);
    });
  };

  // Handle submit main review
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setFeedbackMsg({
        type: "error",
        text: "Vui lòng đăng nhập để gửi đánh giá hoặc bình luận!",
      });
      return;
    }

    if (!commentInput.trim()) {
      setFeedbackMsg({ type: "error", text: "Vui lòng nhập nội dung nhận xét!" });
      return;
    }

    if (!existingOrderReview && (!reviewDonId || reviewDonId <= 0)) {
      setFeedbackMsg({
        type: "error",
        text: "Vui lòng bấm nút Đánh giá từ đơn đặt sân trong Lịch sử đặt sân.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg({ type: "", text: "" });
    const savedScroll = modalScrollRef.current?.scrollTop;

    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("token") || "";

      if (existingOrderReview) {
        const res = await fetch(`${API_BASE_URL}/reviews/co-so/${existingOrderReview.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            so_sao: ratingInput,
            noi_dung: commentInput.trim(),
          }),
        });
        const json = await res.json();
        if (json.success) {
          setFeedbackMsg({ type: "success", text: "✅ Đã cập nhật đánh giá của bạn!" });
          await fetchFacilityReviews(coSoId, true);
          if (modalScrollRef.current && savedScroll !== undefined) {
            modalScrollRef.current.scrollTop = savedScroll;
          }
        } else {
          setFeedbackMsg({ type: "error", text: json.message || "Cập nhật đánh giá thất bại!" });
        }
        return;
      }

      const uploadedMedia: ReviewMediaItem[] = [];

      if (pendingMedia.length > 0) {
        setIsUploadingMedia(true);
        for (const item of pendingMedia) {
          const fileToUpload = item.type === "image" ? await compressImageIfNeeded(item.file) : item.file;
          const formData = new FormData();
          formData.append("file", fileToUpload);
          const upRes = await fetch(`${API_BASE_URL}/upload`, {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: formData,
          });
          const upJson = await upRes.json();
          if (!upRes.ok || !upJson?.success || !upJson?.url) {
            throw new Error(upJson?.message || "Tải ảnh/video lên thất bại!");
          }
          uploadedMedia.push({
            url: upJson.url,
            type: upJson.resource_type === "video" || item.type === "video" ? "video" : "image",
          });
        }
        setIsUploadingMedia(false);
      }

      const res = await fetch(`${API_BASE_URL}/reviews/co-so`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ma_co_so: coSoId,
          ma_don_dat: reviewDonId,
          so_sao: ratingInput,
          noi_dung: commentInput.trim(),
          media_urls: uploadedMedia,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ type: "success", text: "🎉 Cảm ơn bạn đã gửi đánh giá!" });
        setCommentInput("");
        setRatingInput(5);
        pendingMedia.forEach((m) => URL.revokeObjectURL(m.previewUrl));
        setPendingMedia([]);
        await fetchFacilityReviews(coSoId, true);
        if (modalScrollRef.current && savedScroll !== undefined) {
          modalScrollRef.current.scrollTop = savedScroll;
        }
      } else {
        setFeedbackMsg({ type: "error", text: json.message || "Gửi đánh giá thất bại!" });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: getErrorMessage(err, "Lỗi kết nối máy chủ!") });
    } finally {
      setIsUploadingMedia(false);
      setIsSubmitting(false);
    }
  };

  // Handle submit reply (hỗ trợ trả lời mọi tầng bình luận / câu trả lời con)
  const handleSubmitReply = async (parentId: number) => {
    if (!currentUser) {
      setFeedbackMsg({
        type: "error",
        text: "Vui lòng đăng nhập để gửi câu trả lời!",
      });
      return;
    }

    if (!replyInput.trim()) return;

    setIsSubmittingReply(true);
    const savedScroll = modalScrollRef.current?.scrollTop;

    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("token") || "";
      const res = await fetch(`${API_BASE_URL}/reviews/co-so`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ma_co_so: coSoId,
          binh_luan_cha_id: parentId,
          noi_dung: replyInput.trim(),
        }),
      });

      const json = await res.json();
      if (json.success) {
        setReplyingToId(null);
        setReplyInput("");
        setFeedbackMsg({ type: "success", text: "🎉 Đã gửi câu trả lời thành công!" });
        // Tự động mở rộng nhánh câu trả lời vừa gửi để người dùng nhìn thấy ngay
        const rootId = findRootCommentId(reviews, parentId);
        setExpandedCommentIds((prev) => ({
          ...prev,
          [parentId]: true,
          ...(rootId ? { [rootId]: true } : {}),
        }));
        await fetchFacilityReviews(coSoId, true);
        if (modalScrollRef.current && savedScroll !== undefined) {
          modalScrollRef.current.scrollTop = savedScroll;
        }
      } else {
        setFeedbackMsg({ type: "error", text: json.message || "Không thể gửi câu trả lời!" });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Lỗi khi gửi câu trả lời: " + getErrorMessage(err, "Lỗi kết nối máy chủ!") });
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Xác định người dùng có phải là Quản trị viên (Admin)
  const isCurrentUserAdmin = Boolean(
    currentUser && (
      (currentUser.vai_tro || "").toString().trim().toUpperCase() === "ADMIN" ||
      (currentUser.vai_tro || "").toString().trim().toUpperCase() === "QUAN_TRI" ||
      (currentUser.vai_tro || "").toString().trim().toUpperCase() === "QUAN_TRI_VIEN" ||
      currentUser.MaVaiTro === 1
    )
  );

  // Chỉ người tạo bình luận hoặc Quản trị viên mới có quyền xem icon và thao tác Xóa / Sửa
  const canManageComment = (authorId: number) => {
    if (!currentUser) return false;
    return currentUser.id === authorId || isCurrentUserAdmin;
  };

  // Mở chế độ chỉnh sửa bình luận / câu trả lời
  const handleStartEdit = (item: { id: number; noi_dung: string; so_sao?: number | null }) => {
    setEditingCommentId(item.id);
    setEditContentInput(item.noi_dung || "");
    setEditRatingInput(item.so_sao || 5);
  };

  // Hủy chế độ chỉnh sửa
  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditContentInput("");
  };

  // Lưu chỉnh sửa bình luận / câu trả lời (giữ nguyên scroll)
  const handleSaveEdit = async (commentId: number, isReply: boolean = false) => {
    if (!editContentInput.trim()) {
      setFeedbackMsg({ type: "error", text: "Nội dung bình luận không được để trống!" });
      return;
    }

    setIsSubmittingEdit(true);
    const savedScroll = modalScrollRef.current?.scrollTop;

    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("token") || "";
      const res = await fetch(`${API_BASE_URL}/reviews/co-so/${commentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          noi_dung: editContentInput.trim(),
          so_sao: isReply ? null : editRatingInput,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ type: "success", text: "🎉 Đã cập nhật bình luận thành công!" });
        setEditingCommentId(null);
        setEditContentInput("");
        if (coSoId) {
          await fetchFacilityReviews(coSoId, true);
          if (modalScrollRef.current && savedScroll !== undefined) {
            modalScrollRef.current.scrollTop = savedScroll;
          }
        }
      } else {
        setFeedbackMsg({ type: "error", text: json.message || "Không thể cập nhật bình luận!" });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Lỗi khi cập nhật bình luận: " + getErrorMessage(err, "Lỗi kết nối máy chủ!") });
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Mở modal xác nhận xóa bình luận
  const handleDeleteComment = (commentId: number) => {
    setCommentToDelete(commentId);
  };

  // Xác nhận thực hiện xóa bình luận từ modal (giữ nguyên scroll)
  const confirmDeleteComment = async () => {
    if (!commentToDelete) return;

    setIsDeletingComment(true);
    const savedScroll = modalScrollRef.current?.scrollTop;

    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("token") || "";
      const res = await fetch(`${API_BASE_URL}/reviews/co-so/${commentToDelete}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ type: "success", text: "🎉 Đã xóa bình luận thành công!" });
        if (coSoId) {
          await fetchFacilityReviews(coSoId, true);
          if (modalScrollRef.current && savedScroll !== undefined) {
            modalScrollRef.current.scrollTop = savedScroll;
          }
        }
      } else {
        setFeedbackMsg({ type: "error", text: json.message || "Không thể xóa bình luận!" });
      }
    } catch (err) {
      setFeedbackMsg({ type: "error", text: "Lỗi khi xóa bình luận: " + getErrorMessage(err, "Lỗi kết nối máy chủ!") });
    } finally {
      setIsDeletingComment(false);
      setCommentToDelete(null);
    }
  };

  // Format relative time (e.g. 5 phút trước, Hôm nay, Hôm qua...)
  const formatTimeAgo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffSec < 60) return "Vừa xong";
      if (diffMin < 60) return `${diffMin} phút trước`;
      if (diffHour < 24) return `${diffHour} giờ trước`;
      if (diffDay === 1) return "Hôm qua";
      if (diffDay < 7) return `${diffDay} ngày trước`;
      return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const facilityImage =
    coSoData?.hinh_anh ||
    "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1000&q=80";
  const parseAmenities = (rawTienIch?: string | null): string[] => {
    if (rawTienIch && typeof rawTienIch === "string" && rawTienIch.trim()) {
      const trimmed = rawTienIch.trim();
      // Parse JSON array nếu CSDL lưu dạng mảng chuỗi
      if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        try {
          const parsed: unknown = JSON.parse(trimmed);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((item: unknown) => String(item).trim()).filter(Boolean);
          }
        } catch {}
      }
      // Phân tách theo dấu xuống dòng
      if (trimmed.includes("\n")) {
        const lines = trimmed.split("\n").map((l) => l.trim().replace(/^[-*•]\s*/, "")).filter(Boolean);
        if (lines.length > 0) return lines;
      }
      // Phân tách theo dấu chấm phẩy
      if (trimmed.includes(";")) {
        const parts = trimmed.split(";").map((l) => l.trim()).filter(Boolean);
        if (parts.length > 0) return parts;
      }
      return [trimmed];
    }
    return [];
  };

  const facilityAmenities = parseAmenities(coSoData?.tien_ich);

  // Hàm hiển thị bình luận hoặc câu trả lời đệ quy nhiều lớp
  const renderCommentNode = (item: ReviewItem, depth: number = 0) => {
    const isAuthorAdmin =
      item.vai_tro === "ADMIN" ||
      item.vai_tro === "QUAN_TRI" ||
      item.ma_nguoi_dung === 1;

    const isRoot = depth === 0;
    const totalReplies = countTotalReplies(item);
    const hasReplies = Boolean(item.tra_loi && item.tra_loi.length > 0);
    // Mặc định câu trả lời bị ẩn, chỉ khi nhấn "Xem ... câu trả lời" mới hiện ra.
    // Nếu ở cấp con (depth > 0), khi nhánh gốc đã mở thì hiện các câu trả lời bên trong,
    // hoặc người dùng có thể chủ động ẩn/hiện từng nhánh nếu muốn.
    const isExpanded = isRoot
      ? Boolean(expandedCommentIds[item.id])
      : expandedCommentIds[item.id] !== false;

    return (
      <div
        key={item.id}
        className={`transition-colors ${
          isRoot
            ? `p-4 rounded-2xl border space-y-3 ${
                isDarkMode
                  ? "bg-slate-950/50 border-slate-800"
                  : "bg-white border-slate-200 shadow-md"
              }`
            : `p-2.5 sm:p-3 rounded-xl border space-y-2 ${
                isAuthorAdmin
                  ? isDarkMode
                    ? "bg-emerald-950/20 border-emerald-500/30"
                    : "bg-emerald-50/80 border-emerald-200"
                  : isDarkMode
                    ? "bg-slate-900/60 border-slate-800/80"
                    : "bg-slate-50 border-slate-200"
              }`
        }`}
      >
        {/* HEADER: AVATAR, TÊN, HUY HIỆU, SAO, THỜI GIAN & NÚT SỬA/XÓA */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {/* Avatar */}
            <div
              className={`rounded-full relative flex items-center justify-center font-bold text-white shrink-0 overflow-hidden shadow-sm ${
                isRoot
                  ? "w-9 h-9 bg-gradient-to-tr from-emerald-600 to-teal-500 text-xs"
                  : isAuthorAdmin
                    ? "w-6 h-6 bg-emerald-500 text-slate-950 font-black text-[9px]"
                    : isDarkMode
                      ? "w-6 h-6 bg-slate-800 text-slate-300 text-[9px]"
                      : "w-6 h-6 bg-slate-200 text-slate-700 text-[9px]"
              }`}
            >
              {item.anh_dai_dien ? (
                <>
                  <img
                    src={item.anh_dai_dien}
                    alt={item.ho_ten || "Avatar"}
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover relative z-10"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.parentElement?.querySelector(".avatar-fallback-text");
                      if (fallback) (fallback as HTMLElement).style.display = "flex";
                    }}
                  />
                  <span className="avatar-fallback-text hidden absolute inset-0 items-center justify-center w-full h-full">
                    {item.ho_ten ? item.ho_ten.substring(0, 2).toUpperCase() : (isAuthorAdmin ? "QT" : "KH")}
                  </span>
                </>
              ) : (
                <span>
                  {item.ho_ten ? item.ho_ten.substring(0, 2).toUpperCase() : (isAuthorAdmin ? "QT" : "KH")}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`font-bold ${
                    isRoot
                      ? `text-xs ${isDarkMode ? "text-white" : "text-slate-900"}`
                      : `text-[11px] ${isDarkMode ? "text-white" : "text-slate-900"}`
                  }`}
                >
                  {item.ho_ten}
                </span>

                {isAuthorAdmin ? (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase flex items-center gap-0.5 ${
                      isRoot
                        ? "bg-rose-500/20 text-rose-500 border border-rose-500/30"
                        : "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    }`}
                  >
                    <ShieldCheck className="w-2.5 h-2.5" />
                    <span>{isRoot ? "Quản trị viên" : "BQL Cơ sở"}</span>
                  </span>
                ) : (
                  <span
                    className={`font-medium ${
                      isRoot
                        ? `text-[10px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`
                        : `text-[9px] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`
                    }`}
                  >
                    {isRoot ? "Khách hàng" : "Khách"}
                  </span>
                )}

                {/* Nhãn Đang trả lời cho ai (nếu có ở các tầng phản hồi) */}
                {!isRoot && item.tra_loi_cho_ho_ten && (
                  <span className="text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-500/25">
                    <CornerDownRight className="w-2.5 h-2.5 shrink-0" />
                    <span>@{item.tra_loi_cho_ho_ten}</span>
                  </span>
                )}

                <span
                  className={`text-[9px] ${
                    isDarkMode ? "text-slate-500" : "text-slate-400"
                  }`}
                >
                  • {formatTimeAgo(item.ngay_tao)}
                </span>
              </div>

              {/* Dãy sao nếu có (ở bình luận gốc) */}
              {isRoot && item.so_sao && item.so_sao > 0 && (
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= item.so_sao!
                            ? "text-amber-400 fill-amber-400"
                            : isDarkMode ? "text-slate-700" : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CÁC NÚT THAO TÁC: CHỈ HIỂN THỊ ICON SỬA & XÓA CHO CHỦ BÌNH LUẬN VÀ ADMIN */}
          {canManageComment(item.ma_nguoi_dung) && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleStartEdit(item)}
                title="Chỉnh sửa bình luận"
                className={`text-slate-400 hover:text-emerald-500 rounded transition-colors cursor-pointer hover:bg-emerald-500/10 ${
                  isRoot ? "p-1" : "p-0.5"
                }`}
              >
                <Edit2 className={isRoot ? "w-3.5 h-3.5" : "w-3 h-3"} />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteComment(item.id)}
                title="Xóa bình luận"
                className={`text-slate-400 hover:text-rose-500 rounded transition-colors cursor-pointer hover:bg-rose-500/10 ${
                  isRoot ? "p-1" : "p-0.5"
                }`}
              >
                <Trash2 className={isRoot ? "w-3.5 h-3.5" : "w-3 h-3"} />
              </button>
            </div>
          )}
        </div>

        {/* NỘI DUNG HOẶC KHUNG CHỈNH SỬA BÌNH LUẬN */}
        {editingCommentId === item.id ? (
          <div
            className={`mt-2 rounded-xl border space-y-2.5 animate-in fade-in duration-200 ${
              isRoot ? "p-3.5" : "p-2.5"
            } ${
              isDarkMode
                ? "bg-slate-900 border-emerald-500/40"
                : "bg-slate-50 border-emerald-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                <Edit2 className="w-3.5 h-3.5" />
                <span>Chỉnh sửa nội dung</span>
              </span>
              {/* Cho phép sửa sao nếu là bình luận gốc */}
              {isRoot && (
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditRatingInput(s)}
                      className="p-0.5 cursor-pointer hover:scale-125 transition-transform"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          s <= editRatingInput
                            ? "text-amber-400 fill-amber-400"
                            : isDarkMode ? "text-slate-700" : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-amber-500 ml-1">
                    ({editRatingInput}★)
                  </span>
                </div>
              )}
            </div>

            <textarea
              rows={isRoot ? 3 : 2}
              value={editContentInput}
              onChange={(e) => setEditContentInput(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:border-emerald-500 border transition-colors ${
                isDarkMode
                  ? "bg-slate-950 border-slate-700 text-white"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
              maxLength={1000}
              autoFocus
            />

            <div className="flex justify-end items-center gap-2">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSubmittingEdit}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  isDarkMode
                    ? "text-slate-400 hover:text-white bg-slate-800"
                    : "text-slate-600 hover:text-slate-900 bg-slate-200"
                }`}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmittingEdit || !editContentInput.trim()}
                onClick={() => handleSaveEdit(item.id, !isRoot)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-black text-slate-950 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 transition-all"
              >
                {isSubmittingEdit ? (
                  <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <p
              className={`text-xs leading-relaxed ${
                isRoot
                  ? `pl-11 ${isDarkMode ? "text-slate-200" : "text-slate-700"}`
                  : `pl-8 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`
              }`}
            >
              {item.noi_dung}
            </p>

            {(() => {
              let mediaItems: ReviewMediaItem[] = Array.isArray(item.media_list) ? item.media_list : [];
              if (mediaItems.length === 0 && item.media_urls) {
                try {
                  const parsed = JSON.parse(item.media_urls);
                  if (Array.isArray(parsed)) mediaItems = parsed;
                } catch {}
              }
              if (mediaItems.length === 0) return null;
              return (
                <div className={`${isRoot ? "pl-11" : "pl-8"} flex flex-wrap gap-2 pt-1`}>
                  {mediaItems.map((m, idx) =>
                    m.type === "video" ? (
                      <video
                        key={`${m.url}_${idx}`}
                        src={m.url}
                        controls
                        preload="metadata"
                        className="w-52 max-h-36 rounded-xl border border-slate-500/30 bg-black object-contain"
                      />
                    ) : (
                      <button
                        key={`${m.url}_${idx}`}
                        type="button"
                        onClick={() => setLightboxImage(m.url)}
                        className="rounded-xl overflow-hidden border border-slate-500/30 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={m.url}
                          alt="Ảnh đánh giá"
                          className="w-20 h-20 object-cover"
                        />
                      </button>
                    )
                  )}
                </div>
              );
            })()}

            {/* NÚT BẤM TRẢ LỜI CỦA BÌNH LUẬN & TẤT CẢ CÂU TRẢ LỜI CON */}
            <div className={`${isRoot ? "pl-11" : "pl-8"} flex items-center gap-3 pt-0.5`}>
              <button
                type="button"
                onClick={() => {
                  if (replyingToId === item.id) {
                    setReplyingToId(null);
                    setReplyInput("");
                  } else {
                    setReplyingToId(item.id);
                    setReplyInput("");
                  }
                }}
                className={`text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  isDarkMode
                    ? "text-emerald-400 hover:text-emerald-300"
                    : "text-emerald-600 hover:text-emerald-700"
                }`}
              >
                <CornerDownRight className="w-3 h-3" />
                <span>{replyingToId === item.id ? "Hủy trả lời" : "Trả lời"}</span>
              </button>
            </div>
          </>
        )}

        {/* KHUNG NHẬP CÂU TRẢ LỜI CHO ITEM NÀY (INLINE REPLY FORM) */}
        {replyingToId === item.id && (
          <div
            className={`${isRoot ? "ml-11" : "ml-8"} mt-2 p-3 rounded-xl border space-y-2 animate-in fade-in duration-200 ${
              isDarkMode
                ? "bg-slate-900 border-emerald-500/30"
                : "bg-slate-50 border-emerald-500/40"
            }`}
          >
            <span
              className={`text-[11px] font-bold flex items-center gap-1.5 ${
                isDarkMode ? "text-slate-300" : "text-slate-700"
              }`}
            >
              <CornerDownRight className="w-3 h-3 text-emerald-500" />
              <span>Trả lời @{item.ho_ten}:</span>
            </span>
            <textarea
              rows={2}
              value={replyInput}
              onChange={(e) => setReplyInput(e.target.value)}
              placeholder={`Nhập câu trả lời của bạn gửi đến @${item.ho_ten}...`}
              className={`w-full px-3 py-1.5 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition-colors border ${
                isDarkMode
                  ? "bg-slate-950 border-slate-700 text-white"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReplyingToId(null);
                  setReplyInput("");
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  isDarkMode
                    ? "text-slate-400 hover:text-white bg-slate-800"
                    : "text-slate-600 hover:text-slate-900 bg-slate-200"
                }`}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmittingReply || !replyInput.trim()}
                onClick={() => handleSubmitReply(item.id)}
                className="px-3 py-1 rounded-lg text-[11px] font-black text-slate-950 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
              >
                {isSubmittingReply ? "Đang gửi..." : "Gửi trả lời"}
              </button>
            </div>
          </div>
        )}

        {/* KHU VỰC CÂU TRẢ LỜI CON (ẨN / HIỆN CÂU TRẢ LỜI) */}
        {hasReplies && (
          <>
            {/* Khi đang ẩn: hiển thị nút "Xem ... câu trả lời" */}
            {!isExpanded && (
              <div className={`${isRoot ? "pl-11" : "pl-8"} pt-1`}>
                <button
                  type="button"
                  onClick={() => toggleReplies(item.id)}
                  className="inline-flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 hover:underline transition-all cursor-pointer group"
                >
                  <span className="w-5 sm:w-6 h-[1.5px] bg-emerald-500/60 group-hover:bg-emerald-400 transition-colors" />
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" />
                  <span>Xem {totalReplies} câu trả lời</span>
                </button>
              </div>
            )}

            {/* Khi được mở: hiển thị toàn bộ danh sách câu trả lời con và nút "Ẩn câu trả lời" */}
            {isExpanded && (
              <div className="space-y-2">
                <div
                  className={`pt-2 space-y-2.5 border-l-2 ${
                    isRoot
                      ? "ml-4 sm:ml-11 pl-3 sm:pl-4 border-slate-200 dark:border-slate-800"
                      : "ml-2 sm:ml-4 pl-2.5 sm:pl-3 border-emerald-500/25"
                  }`}
                >
                  {item.tra_loi!.map((childReply) => renderCommentNode(childReply, depth + 1))}
                </div>

                <div className={`${isRoot ? "pl-11" : "pl-8"} pt-0.5`}>
                  <button
                    type="button"
                    onClick={() => toggleReplies(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:underline transition-all cursor-pointer group"
                  >
                    <span className="w-4 h-[1.5px] bg-slate-400/50 group-hover:bg-slate-400 transition-colors" />
                    <ChevronUp className="w-3.5 h-3.5 transition-transform group-hover:-translate-y-0.5" />
                    <span>Ẩn câu trả lời</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[999999] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-hidden animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-5xl xl:max-w-6xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 ${isDarkMode
            ? "bg-slate-900 border-slate-700/80 text-white shadow-black/90"
            : "bg-white border-slate-200 text-slate-900 shadow-2xl"
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER MODAL CỐ ĐỊNH */}
        <div
          className={`px-4 py-3 sm:px-6 sm:py-3.5 border-b flex items-center justify-between gap-3 shrink-0 ${isDarkMode ? "bg-slate-950/95 border-slate-800" : "bg-slate-50 border-slate-200"
            }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {(() => {
              const visual = getSportVisual(coSoData);
              return (
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr ${visual.gradient} flex items-center justify-center text-lg sm:text-xl shadow-md shrink-0 border border-white/20 select-none`}>
                  <span>{visual.icon}</span>
                </div>
              );
            })()}
            <div className="min-w-0">
              <h2 className={`text-sm sm:text-base font-black truncate leading-tight flex items-center gap-2 ${
                isDarkMode ? "text-white" : "text-slate-900"
              }`}>
                <span>{coSoData?.ten_co_so || "Chi Tiết Cơ Sở"}</span>
                {coSoData && (
                  <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                    isDarkMode
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}>
                    {coSoData.loai_san_chinh || "Đa môn"}
                  </span>
                )}
              </h2>
              <p className={`text-[11px] truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Thông tin cơ sở, tiện ích và đánh giá từ người chơi
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shrink-0 ${
              isDarkMode
                ? "bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700"
                : "bg-slate-200/80 hover:bg-slate-300 text-slate-700 hover:text-slate-900 border-slate-300"
            }`}
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* THÂN MODAL DẠNG NGANG GỌN GÀNG */}
        <div
          ref={modalScrollRef}
          className={`flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 ${
            isDarkMode ? "bg-slate-900/50" : "bg-slate-50/70"
          }`}
        >
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className={`text-xs font-semibold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Đang tải thông tin cơ sở và đánh giá...
              </p>
            </div>
          ) : !coSoData ? (
            <div className="py-16 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <p className={`text-sm font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                {feedbackMsg.text || "Không tìm thấy cơ sở."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* CỘT TRÁI: THÔNG TIN CƠ SỞ */}
              <div className="lg:col-span-5 flex flex-col gap-3.5">
                <div className={`w-full aspect-[16/10] relative rounded-2xl overflow-hidden border group shadow-md shrink-0 ${
                  isDarkMode ? "border-slate-800" : "border-slate-200"
                }`}>
                  <img
                    src={facilityImage}
                    alt={coSoData.ten_co_so}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-3.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase shadow-sm ${
                        Boolean(coSoData.trang_thai)
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-amber-500 text-slate-950"
                      }`}>
                        {Boolean(coSoData.trang_thai) ? "Đang hoạt động" : "Ngừng hoạt động"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/80 text-white backdrop-blur-sm border border-slate-700">
                        {coSoData.loai_san_chinh || "Đa môn"}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-sm text-amber-400 border border-amber-400/30 text-[11px] font-black">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{Number(coSoData.diem_trung_binh || 0).toFixed(1)}</span>
                        </div>
                        <span className="text-[11px] text-slate-300 font-medium drop-shadow">
                          ({coSoData.tong_danh_gia || 0} đánh giá)
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-white drop-shadow-md">
                        {coSoData.ten_co_so}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className={`p-3.5 rounded-2xl border ${
                  isDarkMode ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"
                }`}>
                  <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                    Thông tin cơ sở
                  </h3>
                  <dl className={`space-y-2 text-xs ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                    <div><dt className="inline font-bold">Địa chỉ: </dt><dd className="inline">{[coSoData.dia_chi, coSoData.quan_huyen, coSoData.tinh_thanh].filter(Boolean).join(", ")}</dd></div>
                    <div><dt className="inline font-bold">Giờ hoạt động: </dt><dd className="inline">{coSoData.gio_mo_cua || "06:00"} – {coSoData.gio_dong_cua || "23:00"}</dd></div>
                    {coSoData.so_dien_thoai && <div><dt className="inline font-bold">Điện thoại: </dt><dd className="inline">{coSoData.so_dien_thoai}</dd></div>}
                    <div><dt className="inline font-bold">Sân đang hoạt động: </dt><dd className="inline">{coSoData.so_san_hoat_dong || 0}</dd></div>
                  </dl>
                  {coSoData.mo_ta && <p className={`text-xs mt-3 whitespace-pre-line ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>{coSoData.mo_ta}</p>}
                </div>

                {/* TIỆN ÍCH & ĐẶC QUYỀN SÂN (DỮ LIỆU THẬT TỪ CSDL) */}
                <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  isDarkMode ? "bg-slate-950/60 border-slate-800" : "bg-white border-slate-200"
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase tracking-wider block ${
                      isDarkMode ? "text-slate-400" : "text-slate-600"
                    }`}>
                      Tiện ích cơ sở
                    </span>
                  </div>
                  {facilityAmenities.length > 0 ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {facilityAmenities.map((amenity, idx) => (
                      <div key={idx} className="flex items-start gap-1.5 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className={`text-[11px] font-medium leading-snug break-words ${
                          isDarkMode ? "text-slate-300" : "text-slate-700"
                        }`}>
                          {amenity}
                        </span>
                      </div>
                    ))}
                  </div> : <p className="text-xs text-slate-500">Cơ sở chưa cập nhật tiện ích.</p>}
                </div>

              </div>

              {/* CỘT PHẢI (COL-SPAN-7): ĐÁNH GIÁ, FORM GỬI & DANH SÁCH BÌNH LUẬN */}
              <div className="lg:col-span-7 flex flex-col gap-3.5">
                {/* THỐNG KÊ ĐÁNH GIÁ TỔNG QUAN */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode
                    ? "bg-slate-950/60 border-slate-800"
                    : "bg-white border-slate-200 shadow-sm"
                }`}>
                  <div className="grid grid-cols-12 gap-3 items-center">
                    {/* ĐIỂM TRUNG BÌNH */}
                    <div className={`col-span-4 flex flex-col items-center justify-center text-center pr-3 border-r ${
                      isDarkMode ? "border-slate-800" : "border-slate-200"
                    }`}>
                      <span className="text-3xl sm:text-4xl font-black text-amber-500 leading-none">
                        {Number(coSoData.diem_trung_binh || 0).toFixed(1)}
                      </span>
                      <div className="flex items-center gap-0.5 my-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${s <= Math.round(coSoData.diem_trung_binh || 0)
                                ? "text-amber-400 fill-amber-400"
                                : isDarkMode ? "text-slate-700" : "text-slate-300"
                              }`}
                          />
                        ))}
                      </div>
                      <span className={`text-[11px] ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                        Dựa trên <strong>{coSoData.tong_danh_gia || 0}</strong> lượt đánh giá
                      </span>
                    </div>

                    {/* THANH PHÂN PHỐI SỐ SAO */}
                    <div className="col-span-8 space-y-1 pl-1">
                      {[5, 4, 3, 2, 1].map((starNum) => {
                        const count = Number(coSoData[`sao_${starNum}` as keyof FacilityStats] || 0);
                        const total = Number(coSoData.tong_danh_gia || 0);
                        const pct = total ? Math.round((count / total) * 100) : 0;
                        return (
                          <div key={starNum} className={`flex items-center gap-2 text-[11px] ${
                            isDarkMode ? "text-slate-400" : "text-slate-600"
                          }`}>
                            <span className={`w-8 text-right font-bold flex items-center justify-end gap-0.5 ${
                              isDarkMode ? "text-slate-300" : "text-slate-700"
                            }`}>
                              <span>{starNum}</span>
                              <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                            </span>
                            <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${
                              isDarkMode ? "bg-slate-800" : "bg-slate-100 border border-slate-200"
                            }`}>
                              <div
                                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className={`w-6 text-right font-mono text-[10px] ${
                              isDarkMode ? "text-slate-400" : "text-slate-500"
                            }`}>{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* FORM GỬI ĐÁNH GIÁ & BÌNH LUẬN */}
                <div
                  ref={reviewFormRef}
                  className={`p-4 rounded-2xl border space-y-2.5 ${
                    isDarkMode
                      ? "bg-slate-950/80 border-slate-800"
                      : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className={`text-xs font-black flex items-center gap-1.5 ${
                      isDarkMode ? "text-white" : "text-slate-900"
                    }`}>
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {existingOrderReview
                          ? "Chỉnh Sửa Đánh Giá Của Bạn"
                          : reviewDonId
                            ? "Viết Đánh Giá Của Bạn"
                            : "Đánh Giá Cơ Sở"}
                      </span>
                    </h4>
                    {reviewDonId && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        existingOrderReview
                          ? isDarkMode
                            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : isDarkMode
                            ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                            : "bg-amber-50 border-amber-200 text-amber-700"
                      }`}>
                        {existingOrderReview
                          ? `Đơn #${reviewDonId} • Đã đánh giá (có thể sửa)`
                          : `Đơn #${reviewDonId} • Đánh giá 1 lần`}
                      </span>
                    )}
                  </div>

                  {feedbackMsg.text && (
                    <div
                      className={`p-2 rounded-xl text-xs flex items-center gap-1.5 ${feedbackMsg.type === "success"
                          ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                          : "bg-rose-500/15 border border-rose-500/30 text-rose-400"
                        }`}
                    >
                      {feedbackMsg.type === "success" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{feedbackMsg.text}</span>
                    </div>
                  )}

                  {currentUser ? (
                    reviewDonId ? (
                    <form onSubmit={handleSubmitReview} className="space-y-2.5">
                      {/* CHỌN SỐ SAO */}
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                          Chấm điểm:
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              type="button"
                              key={s}
                              onMouseEnter={() => setHoverRating(s)}
                              onMouseLeave={() => setHoverRating(0)}
                              onClick={() => setRatingInput(s)}
                              className="p-0.5 cursor-pointer transition-transform hover:scale-125 focus:outline-none"
                            >
                              <Star
                                className={`w-4 h-4 transition-colors ${s <= (hoverRating || ratingInput)
                                    ? "text-amber-400 fill-amber-400"
                                    : isDarkMode ? "text-slate-700" : "text-slate-300"
                                  }`}
                              />
                            </button>
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-amber-500">
                          {ratingInput === 5
                            ? "Tuyệt vời (5★)"
                            : ratingInput === 4
                              ? "Rất tốt (4★)"
                              : ratingInput === 3
                                ? "Bình thường (3★)"
                                : ratingInput === 2
                                  ? "Chưa hài lòng (2★)"
                                  : "Tệ (1★)"}
                        </span>
                      </div>

                      {/* Ô NHẬP NHẬN XÉT */}
                      <div className="relative">
                        <textarea
                          rows={2}
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          placeholder="Chia sẻ trải nghiệm tại cơ sở này (chất lượng sân, dịch vụ, tiện ích...)"
                          className={`w-full px-3 py-2 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition-colors border ${
                            isDarkMode
                              ? "bg-slate-900 border-slate-700 text-white"
                              : "bg-slate-50 border-slate-200 text-slate-900"
                          }`}
                          required
                          maxLength={1000}
                        />
                      </div>

                      {pendingMedia.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {pendingMedia.map((m) => (
                            <div
                              key={m.id}
                              className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-500/30 bg-slate-900"
                            >
                              {m.type === "video" ? (
                                <video src={m.previewUrl} className="w-full h-full object-cover" muted />
                              ) : (
                                <img src={m.previewUrl} alt="Xem trước" className="w-full h-full object-cover" />
                              )}
                              <button
                                type="button"
                                onClick={() => removePendingMedia(m.id)}
                                title="Xóa tệp này"
                                className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <input
                        ref={mediaInputRef}
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime"
                        multiple
                        onChange={handleSelectMediaFiles}
                        className="hidden"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {!existingOrderReview ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isSubmitting || pendingMedia.length >= 4}
                              onClick={() => mediaInputRef.current?.click()}
                              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                                isDarkMode
                                  ? "bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-500"
                                  : "bg-slate-50 border-slate-300 text-slate-700 hover:border-emerald-500"
                              }`}
                            >
                              <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                              <Video className="w-3.5 h-3.5 text-sky-500" />
                              <span>Thêm ảnh / video</span>
                            </button>
                            <span className="text-[10px] text-slate-400">
                              Tối đa 3 ảnh (≤5MB) &amp; 1 video (≤20MB)
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Mỗi đơn đặt sân chỉ đánh giá 1 lần. Bạn có thể chỉnh sửa sao &amp; nội dung tại đây.
                          </span>
                        )}
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting ? (
                            <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                          ) : existingOrderReview ? (
                            <Edit2 className="w-3.5 h-3.5" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isUploadingMedia
                              ? "Đang tải ảnh/video..."
                              : existingOrderReview
                                ? "Lưu Sửa Đánh Giá"
                                : "Gửi Đánh Giá"}
                          </span>
                        </button>
                      </div>
                    </form>
                    ) : (
                      <div className={`p-3 rounded-xl border text-center space-y-2 ${
                        isDarkMode
                          ? "bg-slate-900 border-slate-800 text-slate-300"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}>
                        <p className="text-xs leading-relaxed">
                          Mỗi đơn đặt sân chỉ được đánh giá <strong>1 lần</strong> (có thể chỉnh sửa lại). Để gửi đánh giá mới, vui lòng vào <strong>Lịch sử đặt sân</strong> và nhấn nút <strong>Đánh giá</strong> ở đơn tương ứng.
                        </p>
                        <a
                          href="/history"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-extrabold text-xs shadow-sm transition-all"
                        >
                          <Star className="w-3.5 h-3.5 fill-slate-950" />
                          <span>Đi tới Lịch sử đặt sân</span>
                        </a>
                      </div>
                    )
                  ) : (
                    <div className={`p-3 rounded-xl border text-center space-y-1.5 ${
                      isDarkMode
                        ? "bg-slate-900 border-slate-800 text-slate-400"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}>
                      <p className="text-xs">
                        Bạn cần đăng nhập tài khoản để chấm điểm và gửi bình luận đánh giá cơ sở.
                      </p>
                      <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isDarkMode
                          ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/25"
                          : "text-emerald-700 bg-emerald-50 border border-emerald-200"
                      }`}>
                        Vui lòng đăng nhập từ menu đầu trang
                      </span>
                    </div>
                  )}
                </div>

                {/* DANH SÁCH BÌNH LUẬN & TRẢ LỜI */}
                <div className="space-y-3">
                  <div className={`flex items-center justify-between border-b pb-1.5 ${
                    isDarkMode ? "border-slate-800" : "border-slate-200"
                  }`}>
                    <h4 className={`text-xs font-black flex items-center gap-1.5 ${
                      isDarkMode ? "text-white" : "text-slate-900"
                    }`}>
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Nhận Xét Từ Cộng Đồng Người Chơi</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                        isDarkMode ? "text-emerald-400 bg-emerald-500/15" : "text-emerald-700 bg-emerald-100"
                      }`}>
                        {totalReviewsCount}
                      </span>
                    </h4>
                  </div>

                  {reviews.length === 0 ? (
                    <div className={`py-6 text-center text-xs ${
                      isDarkMode ? "text-slate-500" : "text-slate-400"
                    }`}>
                      <MessageSquare className={`w-6 h-6 mx-auto mb-1.5 ${
                        isDarkMode ? "text-slate-700" : "text-slate-300"
                      }`} />
                      <p>Chưa có đánh giá nào cho cơ sở này. Hãy là người đầu tiên đánh giá!</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                      {reviews.map((rev) => renderCommentNode(rev, 0))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL XÁC NHẬN XÓA BÌNH LUẬN (DẠNG MODAL ĐẸP THAY THẾ WINDOW.CONFIRM) */}
      {commentToDelete !== null && (
        <div
          className="fixed inset-0 z-[9999999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => {
            if (!isDeletingComment) setCommentToDelete(null);
          }}
        >
          <div
            className={`relative w-full max-w-sm rounded-3xl border p-6 shadow-2xl text-center space-y-4 animate-in zoom-in-95 duration-200 ${
              isDarkMode
                ? "bg-slate-900 border-slate-700/80 text-white"
                : "bg-white border-slate-200 text-slate-900 shadow-2xl"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ICON THÙNG RÁC ĐỎ NỔI BẬT */}
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
              <Trash2 className="w-8 h-8 stroke-[2.2]" />
            </div>

            <div className="space-y-1.5">
              <h3 className={`text-lg font-black ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                Xác nhận xóa bình luận
              </h3>
              <p className={`text-xs leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                Bạn có chắc chắn muốn xóa bình luận này không? Hành động này sẽ xóa vĩnh viễn và không thể hoàn tác.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCommentToDelete(null)}
                disabled={isDeletingComment}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isDarkMode
                    ? "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                    : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmDeleteComment}
                disabled={isDeletingComment}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
              >
                {isDeletingComment ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>{isDeletingComment ? "Đang xóa..." : "Xác nhận xóa"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Phóng to ảnh đánh giá"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

