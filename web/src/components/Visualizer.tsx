import { useEffect, useRef } from 'react';
import { getAnalyser } from '../store/player';

export function Visualizer({ active, bars = 44, className }: { active: boolean; bars?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number>(0);
  const smoothRef = useRef<number[]>(new Array(bars).fill(0));
  const peakRef = useRef(48);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const analyser = getAnalyser();
      const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      if (analyser && data) analyser.getByteFrequencyData(data);

      const width = rect.width;
      const height = rect.height;
      const gap = 2.5;
      const barWidth = Math.max(1.4, width / bars - gap);
      const gradient = ctx.createLinearGradient(0, height, 0, 0);
      gradient.addColorStop(0, 'rgba(139, 92, 246, 0.95)');
      gradient.addColorStop(0.55, 'rgba(167, 139, 250, 0.9)');
      gradient.addColorStop(1, 'rgba(244, 245, 248, 0.9)');

      for (let i = 0; i < bars; i += 1) {
        let target = 0;
        if (active) {
          if (data) {
            const usable = Math.min(data.length, 180);
            let peak = 24;
            for (let bin = 1; bin < usable; bin += 1) peak = Math.max(peak, data[bin] ?? 0);
            peakRef.current = Math.max(peak, peakRef.current * 0.93);
            const index = Math.min(usable - 1, Math.floor((i / bars) ** 2 * usable));
            const level = Math.min(1, (data[index] ?? 0) / peakRef.current);
            target = Math.min(0.86, level ** 1.2 * 0.9);
          } else {
            target = 0.18 + Math.abs(Math.sin(i * 0.7 + Date.now() / 620)) * 0.32;
          }
        } else {
          target = 0.06 + Math.abs(Math.sin(i * 0.35)) * 0.04;
        }
        const current = smoothRef.current[i] ?? 0;
        const eased = current + (target - current) * 0.28;
        smoothRef.current[i] = eased;
        const barHeight = Math.max(2, Math.min(height, eased * height));
        const x = i * (barWidth + gap);
        const radius = Math.min(barWidth / 2, 2.5);
        ctx.fillStyle = gradient;
        ctx.globalAlpha = active ? 0.95 : 0.4;
        ctx.beginPath();
        ctx.roundRect(x, height - barHeight, barWidth, barHeight, radius);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      frameRef.current = requestAnimationFrame(draw);
    };
    frameRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [active, bars]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
}
