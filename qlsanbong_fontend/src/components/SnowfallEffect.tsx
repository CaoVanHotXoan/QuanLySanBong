import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  isCrystal: boolean;
  rotation: number;
  rotSpeed: number;
}

const DURATION_MS = 4000;
const FADE_IN_MS = 250;
const FADE_OUT_START_MS = 2600;

function createFlake(w: number, h: number, startTop = false): Flake {
  const isCrystal = Math.random() < 0.35;
  return {
    x: Math.random() * w,
    y: startTop ? -10 - Math.random() * 60 : Math.random() * h * 0.85,
    r: isCrystal ? 4.5 + Math.random() * 4.5 : 1.8 + Math.random() * 2.8,
    speedY: 1.1 + Math.random() * 1.9,
    speedX: (Math.random() - 0.5) * 0.4,
    swayAmp: 0.4 + Math.random() * 0.9,
    swayFreq: 0.015 + Math.random() * 0.02,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.55 + Math.random() * 0.45,
    isCrystal,
    rotation: Math.random() * Math.PI,
    rotSpeed: (Math.random() - 0.5) * 0.025,
  };
}

function drawCrystal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * r;
    const dy = Math.sin(angle) * r;
    ctx.moveTo(0, 0);
    ctx.lineTo(dx, dy);
    // Nhánh nhỏ 2 bên mỗi cánh tuyết
    const bx = Math.cos(angle) * (r * 0.6);
    const by = Math.sin(angle) * (r * 0.6);
    const bLen = r * 0.32;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.6) * bLen, by + Math.sin(angle + 0.6) * bLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.6) * bLen, by + Math.sin(angle - 0.6) * bLen);
  }
  ctx.stroke();
  ctx.restore();
}

export default function SnowfallEffect() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [triggerKey, setTriggerKey] = useState(0);

  useEffect(() => {
    const handleRouteDone = (url: string) => {
      if (url) {
        setTriggerKey((k) => k + 1);
      }
    };
    router.events.on('routeChangeComplete', handleRouteDone);
    return () => {
      router.events.off('routeChangeComplete', handleRouteDone);
    };
  }, [router]);

  useEffect(() => {
    if (triggerKey === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const flakeCount = width < 768 ? 42 : 70;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => createFlake(width, height, false));
    const startTime = performance.now();

    const render = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed >= DURATION_MS) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      let globalAlpha = 1;
      if (elapsed < FADE_IN_MS) {
        globalAlpha = elapsed / FADE_IN_MS;
      } else if (elapsed > FADE_OUT_START_MS) {
        globalAlpha = Math.max(0, 1 - (elapsed - FADE_OUT_START_MS) / (DURATION_MS - FADE_OUT_START_MS));
      }

      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.phase += f.swayFreq;
        f.x += f.speedX + Math.sin(f.phase) * f.swayAmp;
        f.y += f.speedY;
        f.rotation += f.rotSpeed;

        if (f.y > height + 16) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x < -16) f.x = width + 12;
        if (f.x > width + 16) f.x = -12;

        const alpha = f.opacity * globalAlpha;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (isDark) {
          ctx.fillStyle = 'rgba(240, 249, 255, 0.95)';
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
          ctx.shadowColor = 'rgba(186, 230, 253, 0.65)';
          ctx.shadowBlur = 4;
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.75)';
          ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
          ctx.shadowBlur = 3;
        }

        if (f.isCrystal) {
          ctx.lineWidth = 1.25;
          drawCrystal(ctx, f.x, f.y, f.r, f.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [triggerKey]);

  if (triggerKey === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9990]"
    />
  );
}
