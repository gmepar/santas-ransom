"use client";

import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftX: number;
  alpha: number;
  warm: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const SPARK_COLORS = ["#F7EAD7", "#F5B841", "#D9A05B", "#D9383A", "#F2A93B"];

export function PixelSnow() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();

    const flakeCount = Math.min(44, Math.max(18, Math.floor(width / 38)));
    const flakes: Flake[] = Array.from({ length: flakeCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() > 0.7 ? 4 : 3,
      speedY: 0.3 + Math.random() * 0.55,
      driftX: (Math.random() - 0.5) * 0.3,
      alpha: 0.12 + Math.random() * 0.16,
      warm: i % 4 === 0,
    }));

    const sparks: Spark[] = [];

    const handleBackgroundClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest(
          "a, button, input, textarea, label, select, [role='dialog'], [role='tab'], section, header"
        )
      ) {
        return;
      }
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.4;
        const speed = 1.4 + Math.random() * 2.2;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: Math.random() > 0.5 ? 5 : 4,
          life: 0,
          maxLife: 24 + Math.floor(Math.random() * 14),
          color: SPARK_COLORS[i % SPARK_COLORS.length],
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.driftX;
        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x < -6) f.x = width + 4;
        if (f.x > width + 6) f.x = -4;

        ctx.fillStyle = f.warm
          ? `rgba(245, 184, 65, ${f.alpha})`
          : `rgba(247, 234, 215, ${f.alpha})`;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.11;
        s.life += 1;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("click", handleBackgroundClick, { passive: true });
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("click", handleBackgroundClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
