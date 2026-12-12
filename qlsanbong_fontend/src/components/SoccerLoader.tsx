import React from 'react';

/**
 * SVG Trái Banh Bóng Đá Chuẩn (Soccer Ball)
 */
export const SoccerBallIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Vỏ ngoài trái bóng */}
    <circle cx="50" cy="50" r="46" fill="#FFFFFF" stroke="#0f172a" strokeWidth="4" />
    
    {/* Ngũ giác trung tâm */}
    <polygon points="50,33 66,45 60,64 40,64 34,45" fill="#0f172a" />
    
    {/* Các ngũ giác và mảng đen viền ngoài */}
    <polygon points="50,4 62,18 38,18" fill="#0f172a" />
    <polygon points="86,18 96,36 82,34" fill="#0f172a" />
    <polygon points="94,66 78,82 82,64" fill="#0f172a" />
    <polygon points="6,66 22,82 18,64" fill="#0f172a" />
    <polygon points="14,18 4,36 18,34" fill="#0f172a" />

    {/* Các đường may / rãnh bóng kết nối */}
    <line x1="50" y1="18" x2="50" y2="33" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="82" y1="34" x2="66" y2="45" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="82" y1="64" x2="60" y2="64" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="18" y1="64" x2="40" y2="64" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="18" y1="34" x2="34" y2="45" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />

    <line x1="62" y1="18" x2="82" y2="34" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="38" y1="18" x2="18" y2="34" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="82" y1="64" x2="78" y2="82" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="18" y1="64" x2="22" y2="82" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="40" y1="64" x2="22" y2="82" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
    <line x1="60" y1="64" x2="78" y2="82" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

interface SoccerLoaderProps {
  message?: string;
  fullScreen?: boolean;
}

const FLOATING_SPORTS = [
  { icon: '⚽', top: '12%', left: '10%', size: 'text-4xl', rotate: '-12deg', delay: '0s', dur: '3.2s' },
  { icon: '🏸', top: '16%', right: '14%', size: 'text-3xl', rotate: '18deg', delay: '0.2s', dur: '2.9s' },
  { icon: '🏀', top: '36%', left: '18%', size: 'text-3xl', rotate: '8deg', delay: '0.1s', dur: '3.5s' },
  { icon: '🎾', top: '28%', right: '20%', size: 'text-4xl', rotate: '-18deg', delay: '0.3s', dur: '3.1s' },
  { icon: '🏐', bottom: '22%', left: '14%', size: 'text-4xl', rotate: '15deg', delay: '0.15s', dur: '3.4s' },
  { icon: '🏓', bottom: '18%', right: '18%', size: 'text-3xl', rotate: '-10deg', delay: '0.25s', dur: '2.8s' },
  { icon: '⚽', bottom: '12%', left: '44%', size: 'text-2xl', rotate: '25deg', delay: '0.1s', dur: '3.0s' },
  { icon: '🏅', top: '14%', left: '46%', size: 'text-2xl', rotate: '-8deg', delay: '0.35s', dur: '3.3s' },
];

/**
 * Hiệu ứng Loading phong cách Sport247 đồng bộ với SplashScreen
 */
export default function SoccerLoader({
  message = "Đang tải dữ liệu...",
  fullScreen = true,
}: SoccerLoaderProps) {
  const core = (
    <div className="relative flex flex-col items-center justify-center gap-5 px-6 select-none">
      <div className="absolute -inset-14 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none animate-pulse" />

      {/* Logo Card phóng to nảy nhẹ + ánh sáng lướt qua */}
      <div
        style={{ animation: 'loaderLogoIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
        className={`relative rounded-3xl bg-white shadow-2xl shadow-black/40 flex items-center justify-center overflow-hidden ${
          fullScreen ? 'w-24 h-24 sm:w-28 sm:h-28 p-4' : 'w-16 h-16 p-2.5'
        }`}
      >
        <div
          style={{ animation: 'loaderShine 1.4s ease-in-out infinite' }}
          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent pointer-events-none"
        />
        <img
          src="/logo-bird-transparent.png"
          alt="Sport247 Logo"
          className="relative w-full h-full object-contain"
        />
      </div>

      {/* Chữ SPORT247 & thông báo */}
      <div className="relative text-center space-y-2">
        <div
          className={`font-black text-white drop-shadow-md tracking-[0.35em] pl-[0.35em] ${
            fullScreen ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-xl'
          }`}
        >
          SPORT247
        </div>
        <div className="text-[11px] sm:text-xs font-bold tracking-[0.18em] text-emerald-200/90 uppercase">
          {message || 'Sân Thể Thao Trực Tuyến 24/7'}
        </div>

        {/* Thanh tiến trình chạy mượt */}
        <div className="w-36 h-1 mx-auto mt-3 rounded-full bg-white/15 overflow-hidden">
          <div
            style={{ animation: 'loaderProgress 1.2s ease-in-out infinite' }}
            className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-white to-teal-300"
          />
        </div>
      </div>

      <style jsx global>{`
        @keyframes loaderFloat {
          0%, 100% { transform: translateY(0px) rotate(var(--r, 0deg)) scale(1); }
          50% { transform: translateY(-10px) rotate(calc(var(--r, 0deg) + 8deg)) scale(1.06); }
        }
        @keyframes loaderLogoIn {
          0% { opacity: 0; transform: scale(0.75) translateY(10px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes loaderShine {
          0% { transform: translateX(-160%) skewX(-20deg); }
          100% { transform: translateX(260%) skewX(-20deg); }
        }
        @keyframes loaderProgress {
          0% { transform: translateX(-100%); width: 55%; }
          50% { transform: translateX(60%); width: 70%; }
          100% { transform: translateX(210%); width: 55%; }
        }
      `}</style>
    </div>
  );

  if (!fullScreen) {
    return (
      <div className="py-12 flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#065f46] via-[#064e3b] to-[#022c22]">
        {core}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#065f46] via-[#064e3b] to-[#022c22] select-none transition-all duration-300">
      {FLOATING_SPORTS.map((item, idx) => (
        <span
          key={idx}
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            bottom: item.bottom,
            ['--r' as any]: item.rotate,
            animation: `loaderFloat ${item.dur} ease-in-out ${item.delay} infinite`,
          }}
          className={`absolute ${item.size} opacity-20 pointer-events-none select-none`}
        >
          {item.icon}
        </span>
      ))}
      {core}
    </div>
  );
}
