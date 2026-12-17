"use client";

import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { 
  Calendar, 
  Eye, 
  ChevronRight, 
  Sparkles, 
  Tag, 
  ArrowRight,
  TrendingUp,
  ArrowLeft,
  Share2,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  ChevronDown
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useRealtimeCms } from '@/hooks/useRealtimeAndLazy';
import { contentService, TinTucItem, LoaiTinTuc } from '@/services/contentService';
import SoccerLoader from '@/components/SoccerLoader';
import { getOptimizedImageUrl } from '@/utils/imageHelper';

export default function TinTucPage() {
  const router = useRouter();
  const { id } = router.query;
  const { isDarkMode } = useAppTheme(true);

  // Listing state
  const [loaiTinList, setLoaiTinList] = useState<LoaiTinTuc[]>([]);
  const [selectedLoaiId, setSelectedLoaiId] = useState<number | null>(null);
  const [newsList, setNewsList] = useState<TinTucItem[]>([]);
  const [totalNews, setTotalNews] = useState<number>(0);
  const [loadedBatches, setLoadedBatches] = useState<number>(2);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isListLoading, setIsListLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);

  // Detail state
  const [article, setArticle] = useState<TinTucItem | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<TinTucItem[]>([]);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Fetch list data
  useEffect(() => {
    fetchListData();
  }, [selectedLoaiId]);

  // Fetch detail data when id query exists
  useEffect(() => {
    if (id) {
      fetchArticleDetail(id as string);
    } else {
      setArticle(null);
    }
  }, [id]);

  useRealtimeCms(['news'], () => {
    if (id) {
      fetchArticleDetail(id as string);
    } else {
      fetchListData();
    }
  }, true);

  const fetchListData = async () => {
    setIsListLoading(true);
    setListError(null);
    try {
      // 1. Fetch categories
      const loaiRes = await contentService.getLoaiTin();
      if (!loaiRes?.success || !Array.isArray(loaiRes.data)) {
        throw new Error('Không thể tải danh mục tin tức từ cơ sở dữ liệu.');
      }
      setLoaiTinList(loaiRes.data);

      // 2. Fetch initial 6 news items
      const newsRes = await contentService.getTinTucList({
        ma_loai_tin: selectedLoaiId || undefined,
        page: 1,
        limit: 6,
      });

      if (!newsRes?.success || !Array.isArray(newsRes.data)) {
        throw new Error('Không thể tải bài viết từ cơ sở dữ liệu.');
      }
      setNewsList(newsRes.data);
      setTotalNews(newsRes.pagination?.total ?? newsRes.data.length);
      setLoadedBatches(2);
    } catch (error) {
      console.warn('Lỗi lấy dữ liệu tin tức:', error);
      setLoaiTinList([]);
      setNewsList([]);
      setTotalNews(0);
      setListError('Không thể tải tin tức từ cơ sở dữ liệu. Vui lòng thử lại sau.');
    } finally {
      setIsListLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || newsList.length >= totalNews) return;
    setIsLoadingMore(true);
    try {
      const nextPage = loadedBatches + 1;
      const res = await contentService.getTinTucList({
        ma_loai_tin: selectedLoaiId || undefined,
        page: nextPage,
        limit: 3,
      });
      if (res?.success && Array.isArray(res.data)) {
        setNewsList((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const uniqueNew = res.data.filter((item) => !existingIds.has(item.id));
          return [...prev, ...uniqueNew];
        });
        if (typeof res.pagination?.total === 'number') {
          setTotalNews(res.pagination.total);
        }
        setLoadedBatches(nextPage);
      }
    } catch (error) {
      console.warn('Lỗi tải thêm tin tức:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const fetchArticleDetail = async (artId: string) => {
    setIsDetailLoading(true);
    setDetailError(null);
    setArticle(null);
    setRelatedArticles([]);
    try {
      const res = await contentService.getTinTucDetail(artId);
      if (res?.success && res.data) {
        setArticle(res.data);
      } else {
        throw new Error('Không tìm thấy bài viết trong cơ sở dữ liệu.');
      }

      try {
        const relatedRes = await contentService.getTinTucList({ limit: 4 });
        if (relatedRes?.success && Array.isArray(relatedRes.data)) {
          setRelatedArticles(relatedRes.data.filter((a) => String(a.id) !== String(artId)));
        }
      } catch (error) {
        console.warn('Lỗi tải bài viết liên quan:', error);
      }
    } catch (error) {
      console.warn('Lỗi tải bài viết:', error);
      setArticle(null);
      setRelatedArticles([]);
      setDetailError('Không thể tải bài viết từ cơ sở dữ liệu. Vui lòng thử lại sau.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const featuredArticle = newsList.length > 0 ? newsList[0] : null;
  const remainingArticles = newsList.length > 1 ? newsList.slice(1) : [];

  return (
    <div className={`min-h-screen transition-colors duration-300 font-sans ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>
          {id && article 
            ? `${article.tieu_de} | Sport247`
            : 'Tin Tức & Sự Kiện Thể Thao | Sport247'}
        </title>
        <meta 
          name="description" 
          content={id && article?.tom_tat ? article.tom_tat : "Cập nhật tin tức giải đấu, ưu đãi đặt sân và kỹ thuật bóng đá tại Sport247"} 
        />
      </Head>

      <HeaderNav activeTab="news" />

      {/* =====================================================================
          VIEW 1: CHI TIẾT BÀI VIẾT (KHI CÓ QUERY ?id=...)
          ===================================================================== */}
      {id ? (
        <main className="pt-20 md:pt-28 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Nút quay lại & Breadcrumb */}
          <div className="flex items-center justify-between gap-4 mb-8">
            <button
              onClick={() => router.push('/tin-tuc')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isDarkMode 
                  ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800' 
                  : 'bg-white border border-slate-200 text-slate-700 hover:text-black hover:bg-slate-100'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại danh sách tin</span>
            </button>

            <button
              onClick={handleShare}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : isDarkMode
                  ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-400'
                  : 'bg-white border border-slate-200 text-slate-700 hover:text-emerald-600'
              }`}
            >
              {copied ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>Đã sao chép link!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>Chia sẻ bài viết</span>
                </>
              )}
            </button>
          </div>

          {isDetailLoading ? (
            <div className="py-24 flex flex-col items-center justify-center">
              <SoccerLoader message="Đang tải chi tiết bài viết..." />
            </div>
          ) : !article ? (
            <div className="text-center py-20">
              <h2 className="text-2xl font-bold">
                {detailError ? 'Không thể tải bài viết' : 'Không tìm thấy bài viết'}
              </h2>
              {detailError && <p className="mt-2 text-sm text-rose-500">{detailError}</p>}
              <button 
                onClick={() => router.push('/tin-tuc')}
                className="mt-4 inline-block text-emerald-500 hover:underline cursor-pointer font-bold"
              >
                Quay về trang Tin Tức
              </button>
            </div>
          ) : (
            <article className={`rounded-3xl border p-6 sm:p-10 transition-all ${
              isDarkMode ? 'bg-slate-900/70 border-slate-800 shadow-2xl' : 'bg-white border-slate-200 shadow-xl'
            }`}>
              {/* Header bài viết */}
              <div className={`mb-6 border-b pb-6 ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                {article.ten_loai && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mb-4">
                    <Tag className="w-3.5 h-3.5" />
                    {article.ten_loai}
                  </div>
                )}

                <h1 className="text-2xl sm:text-4xl font-black leading-tight mb-4">
                  {article.tieu_de}
                </h1>

                <div className={`flex flex-wrap items-center gap-6 text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    Ngày đăng: {new Date(article.ngay_dang).toLocaleDateString('vi-VN')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-emerald-400" />
                    {article.luot_xem || 0} lượt xem
                  </span>
                </div>
              </div>

              {/* Ảnh đại diện bài viết */}
              {article.hinh_anh && (
                <div className="w-full aspect-video max-h-[480px] rounded-2xl overflow-hidden mb-8 shadow-xl bg-slate-950 flex items-center justify-center border border-slate-800/80">
                  <img
                    src={getOptimizedImageUrl(article.hinh_anh, 1000)}
                    alt={article.tieu_de}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* Tóm tắt */}
              {article.tom_tat && (
                <div className={`p-4 sm:p-5 rounded-2xl font-semibold text-sm sm:text-base mb-8 border-l-4 border-emerald-500 ${
                  isDarkMode ? 'bg-slate-950/60 text-slate-200' : 'bg-emerald-50/70 text-slate-900 font-semibold'
                }`}>
                  {article.tom_tat}
                </div>
              )}

              {/* Nội dung chi tiết */}
              <div className={`max-w-none text-sm sm:text-base leading-relaxed space-y-4 whitespace-pre-line ${
                isDarkMode ? 'text-slate-300' : 'text-slate-800'
              }`}>
                {article.noi_dung}
              </div>
            </article>
          )}

          {/* CÁC TIN TỨC LIÊN QUAN */}
          {relatedArticles.length > 0 && (
            <div className="mt-16">
              <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                <ChevronRight className="w-5 h-5 text-emerald-400" />
                Bài Viết Liên Quan Khác
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedArticles.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => router.push(`/tin-tuc?id=${item.id}`)}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all hover:-translate-y-1 ${
                      isDarkMode 
                        ? 'bg-slate-900/60 border-slate-800 hover:border-emerald-500/40' 
                        : 'bg-white border-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    {item.hinh_anh && (
                      <div className="h-40 rounded-xl overflow-hidden mb-3 bg-slate-950 flex items-center justify-center">
                        <img
                          src={getOptimizedImageUrl(item.hinh_anh, 500)}
                          alt={item.tieu_de}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    {item.ten_loai && <div className="text-[11px] text-emerald-400 font-bold mb-1">{item.ten_loai}</div>}
                    <h4 className="font-bold text-xs line-clamp-2 hover:text-emerald-400 transition-colors">
                      {item.tieu_de}
                    </h4>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      ) : (
        /* =====================================================================
           VIEW 2: DANH SÁCH TẤT CẢ BÀI VIẾT (KHI KHÔNG CÓ QUERY ?id=...)
           ===================================================================== */
        <main className="pt-20 md:pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* BỘ LỌC DANH MỤC & THANH TÌM KIẾM */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-10">
            
            {/* Tabs Loại tin */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
              <button
                onClick={() => setSelectedLoaiId(null)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedLoaiId === null
                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 scale-105'
                    : isDarkMode
                    ? 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-white border border-slate-200 text-slate-700 font-bold hover:text-slate-950'
                }`}
              >
                🔥 Tất cả
              </button>
              {loaiTinList.map((loai) => (
                <button
                  key={loai.id}
                  onClick={() => setSelectedLoaiId(loai.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    selectedLoaiId === loai.id
                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 scale-105'
                      : isDarkMode
                      ? 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                      : 'bg-white border border-slate-200 text-slate-700 font-bold hover:text-slate-950'
                  }`}
                >
                  {loai.ten_loai}
                </button>
              ))}
            </div>

          </div>

          {/* DANH SÁCH BÀI VIẾT */}
          {isListLoading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <SoccerLoader message="Đang tải danh sách tin tức..." />
            </div>
          ) : newsList.length === 0 ? (
            <div className={`p-12 text-center rounded-2xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
              <Sparkles className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold">
                {listError ? 'Không thể tải tin tức' : 'Chưa có bài viết nào'}
              </h3>
              <p className={`text-sm mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                {listError || 'Cơ sở dữ liệu hiện chưa có bài viết phù hợp.'}
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              
              {/* 1. BÀI VIẾT NỔI BẬT NHẤT */}
              {featuredArticle && (
                <div className={`rounded-3xl border overflow-hidden transition-all duration-300 hover:shadow-2xl ${
                  isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/40' : 'bg-white border-slate-200 hover:border-emerald-400'
                }`}>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
                  {featuredArticle.hinh_anh && (
                    <div className="lg:col-span-7 relative h-64 sm:h-80 md:h-96 overflow-hidden bg-slate-950 flex items-center justify-center">
                      <img
                        src={getOptimizedImageUrl(featuredArticle.hinh_anh, 1000)}
                        alt={featuredArticle.tieu_de}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain hover:scale-105 transition-transform duration-500"
                      />
                      {featuredArticle.ten_loai && (
                        <div className="absolute top-4 left-4">
                          <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500 text-slate-950 shadow-md">
                            {featuredArticle.ten_loai}
                          </span>
                        </div>
                      )}
                      </div>
                  )}
                  <div className={`${featuredArticle.hinh_anh ? 'lg:col-span-5' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between`}>
                      <div>
                        <div className={`flex items-center gap-4 text-xs mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                            {new Date(featuredArticle.ngay_dang).toLocaleDateString('vi-VN')}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            {featuredArticle.luot_xem || 0} lượt xem
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black mb-3 line-clamp-2 leading-snug">
                          <Link href={`/tin-tuc?id=${featuredArticle.id}`} className={isDarkMode ? 'hover:text-emerald-400 transition-colors' : 'text-slate-900 hover:text-emerald-600 transition-colors'}>
                            {featuredArticle.tieu_de}
                          </Link>
                        </h2>
                        <p className={`text-xs sm:text-sm line-clamp-3 leading-relaxed mb-6 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                          {featuredArticle.tom_tat || featuredArticle.noi_dung}
                        </p>
                      </div>

                      <Link
                        href={`/tin-tuc?id=${featuredArticle.id}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/30 transition-all w-fit group"
                      >
                        <span>Đọc bài viết</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. GRID CÁC BÀI VIẾT KHÁC */}
              {remainingArticles.length > 0 && (
                <div>
                  <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Tin Tức Thể Thao Mới Nhất
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {remainingArticles.map((item) => (
                      <article
                        key={item.id}
                        className={`rounded-2xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                          isDarkMode
                            ? 'bg-slate-900/60 border-slate-800 hover:border-emerald-500/40'
                            : 'bg-white border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        {item.hinh_anh && (
                          <div className="relative h-48 sm:h-52 overflow-hidden bg-slate-950 flex items-center justify-center">
                            <img
                              src={getOptimizedImageUrl(item.hinh_anh, 600)}
                              alt={item.tieu_de}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-contain hover:scale-105 transition-transform duration-300"
                            />
                            {item.ten_loai && (
                              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-950/80 text-emerald-400 backdrop-blur-md border border-slate-700">
                                {item.ten_loai}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className={`flex items-center gap-3 text-[11px] mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-emerald-400" />
                                {new Date(item.ngay_dang).toLocaleDateString('vi-VN')}
                              </span>
                              <span className="flex items-center gap-1">
                                <Eye className="w-3 h-3 text-emerald-400" />
                                {item.luot_xem || 0}
                              </span>
                            </div>

                            <h4 className="font-bold text-sm sm:text-base mb-2 line-clamp-2 leading-snug">
                              <Link href={`/tin-tuc?id=${item.id}`} className={isDarkMode ? 'hover:text-emerald-400 transition-colors' : 'text-slate-900 hover:text-emerald-600 transition-colors'}>
                                {item.tieu_de}
                              </Link>
                            </h4>

                            <p className={`text-xs line-clamp-2 leading-relaxed mb-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                              {item.tom_tat || item.noi_dung}
                            </p>
                          </div>

                          <Link
                            href={`/tin-tuc?id=${item.id}`}
                            className={`text-xs font-bold flex items-center gap-1 mt-auto pt-2 border-t ${
                              isDarkMode ? 'text-emerald-400 hover:text-emerald-300 border-slate-800/40' : 'text-emerald-700 hover:text-emerald-800 border-slate-200'
                            }`}
                          >
                            Xem chi tiết <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* NÚT XEM THÊM (TẢI THÊM 3 TIN TỨC MỖI LẦN NHẤN) */}
              {newsList.length < totalNews && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs sm:text-sm font-black border shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      isDarkMode
                        ? 'bg-slate-900 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950'
                        : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 shadow-md'
                    }`}
                  >
                    {isLoadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang tải thêm tin tức...</span>
                      </>
                    ) : (
                      <>
                        <span>Xem thêm</span>
                        <ChevronDown className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

            </div>
          )}

        </main>
      )}

      <Footer />
    </div>
  );
}
