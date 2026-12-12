import React, { useEffect, useState } from 'react';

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

export default function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');

  useEffect(() => {
    const fadeTimer = setTimeout(() => setPhase('fading'), 1350);
    const doneTimer = setTimeout(() => setPhase('done'), 1800);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9998] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#065f46] via-[#064e3b] to-[#022c22] transition-opacity duration-500 select-none ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes splashFloat {
          0%, 100% { transform: translateY(0px) rotate(var(--r, 0deg)) scale(1); }
          50% { transform: translateY(-10px) rotate(calc(var(--r, 0deg) + 8deg)) scale(1.06); }
        }
        @keyframes splashLogoIn {
          0% { opacity: 0; transform: scale(0.55) translateY(14px); }
          65% { opacity: 1; transform: scale(1.06) translateY(-2px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes splashTextIn {
          0% { opacity: 0; transform: translateY(14px); letter-spacing: 0.18em; }
          100% { opacity: 1; transform: translateY(0); letter-spacing: 0.38em; }
        }
        @keyframes splashSubIn {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashShine {
          0% { transform: translateX(-140%) skewX(-20deg); }
          100% { transform: translateX(220%) skewX(-20deg); }
        }
        @keyframes splashProgress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

      {/* Họa tiết các môn thể thao bồng bềnh */}
      {FLOATING_SPORTS.map((item, idx) => (
        <span
          key={idx}
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            bottom: item.bottom,
            ['--r' as any]: item.rotate,
            animation: `splashFloat ${item.dur} ease-in-out ${item.delay} infinite`,
          }}
          className={`absolute ${item.size} opacity-20 pointer-events-none select-none`}
        >
          {item.icon}
        </span>
      ))}

      <div className="relative flex flex-col items-center justify-center gap-5 px-6">
        <div className="absolute -inset-14 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none animate-pulse" />

        {/* Logo Card phóng to nảy nhẹ + ánh sáng lướt qua */}
        <div
          style={{ animation: 'splashLogoIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white shadow-2xl shadow-black/40 flex items-center justify-center p-4 overflow-hidden transition-transform duration-500 ${
            phase === 'fading' ? 'scale-105' : ''
          }`}
        >
          <div
            style={{ animation: 'splashShine 1.1s ease-in-out 0.35s forwards' }}
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent pointer-events-none"
          />
          <img
            src="/logo-bird-transparent.png"
            alt="Sport247 Logo"
            className="relative w-full h-full object-contain"
          />
        </div>

        {/* Chữ SPORT247 trượt lên & giãn chữ */}
        <div className="relative text-center space-y-2">
          <div
            style={{ animation: 'splashTextIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both' }}
            className="text-2xl sm:text-4xl font-black text-white drop-shadow-md pl-[0.38em]"
          >
            SPORT247
          </div>
          <div
            style={{ animation: 'splashSubIn 0.55s ease-out 0.35s both' }}
            className="text-[11px] sm:text-xs font-bold tracking-[0.22em] text-emerald-200/85 uppercase"
          >
            Sân Thể Thao Trực Tuyến 24/7
          </div>

          {/* Thanh tiến trình chạy mượt */}
          <div className="w-36 h-1 mx-auto mt-3 rounded-full bg-white/15 overflow-hidden">
            <div
              style={{ animation: 'splashProgress 1.3s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-white to-teal-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
