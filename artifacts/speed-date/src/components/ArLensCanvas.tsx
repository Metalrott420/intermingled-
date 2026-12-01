import React, { useEffect, useRef } from "react";

export type ArLensType =
  | "gold_crown"
  | "cyber_glasses"
  | "romantic_hearts"
  | "beauty_glow"
  | "cinematic"
  | "puppy_ears"
  | "fire_aura"
  | "diamond_sparkle"
  | "vhs_retro"
  | "cosmic_galaxy"
  | "beauty_smooth"
  | "film_noir"
  | "none";

interface ArLensCanvasProps {
  lensId: ArLensType;
  className?: string;
}

export default function ArLensCanvas({ lensId, className = "" }: ArLensCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    // Resize canvas to match parent container
    const resizeCanvas = () => {
      if (canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Particle Systems Setup
    const particles = Array.from({ length: 35 }).map(() => ({
      x: Math.random() * (canvas.width || 300),
      y: Math.random() * (canvas.height || 400),
      size: Math.random() * 4 + 2,
      speedY: Math.random() * 1.5 + 0.5,
      speedX: (Math.random() - 0.5) * 0.8,
      alpha: Math.random() * 0.8 + 0.2,
      rotation: Math.random() * Math.PI * 2,
    }));

    // 60 FPS Render Loop
    const render = () => {
      time += 0.03;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      if (lensId === "gold_crown") {
        // 1. Royal Gold 3D VIP Crown & Shimmer Particle Dust
        // Crown Base Position
        const crownX = w / 2;
        const crownY = h * 0.18;

        // Specular Shimmer Crown Path
        ctx.save();
        ctx.shadowColor = "rgba(212, 175, 55, 0.9)";
        ctx.shadowBlur = 20;

        // Gold Gradient
        const grad = ctx.createLinearGradient(crownX - 60, crownY, crownX + 60, crownY);
        grad.addColorStop(0, "#d4af37");
        grad.addColorStop(0.5, "#fff3b0");
        grad.addColorStop(1, "#f59e0b");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(crownX - 55, crownY + 20);
        ctx.lineTo(crownX - 60, crownY - 20);
        ctx.lineTo(crownX - 25, crownY + 5);
        ctx.lineTo(crownX, crownY - 35);
        ctx.lineTo(crownX + 25, crownY + 5);
        ctx.lineTo(crownX + 60, crownY - 20);
        ctx.lineTo(crownX + 55, crownY + 20);
        ctx.closePath();
        ctx.fill();

        // Crown Jewels
        const jewelColors = ["#ef4444", "#3b82f6", "#10b981"];
        [-45, 0, 45].forEach((offset, idx) => {
          ctx.beginPath();
          ctx.arc(crownX + offset, crownY - 15 + Math.sin(time + idx) * 3, 4, 0, Math.PI * 2);
          ctx.fillStyle = jewelColors[idx];
          ctx.fill();
        });
        ctx.restore();

        // Floating Golden Dust Particles
        particles.forEach((p) => {
          p.y -= p.speedY;
          p.x += Math.sin(time + p.y) * 0.5;
          if (p.y < 0) p.y = h;

          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(212, 175, 55, ${0.4 + Math.sin(time + p.size) * 0.3})`;
          ctx.shadowColor = "#d4af37";
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.restore();
        });
      } else if (lensId === "cyber_glasses") {
        // 2. Cyberpunk Neon Visor & Rotating HUD Target Reticle
        const cx = w / 2;
        const cy = h * 0.32;

        // Glowing Neon Visor
        ctx.save();
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 25;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 4;

        ctx.beginPath();
        ctx.roundRect(cx - 75, cy - 20, 150, 40, 12);
        ctx.fillStyle = "rgba(34, 211, 238, 0.25)";
        ctx.fill();
        ctx.stroke();

        // Neon Scanning Line
        const scanY = cy - 18 + ((Math.sin(time * 3) + 1) / 2) * 36;
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 70, scanY);
        ctx.lineTo(cx + 70, scanY);
        ctx.stroke();

        // Rotating HUD Reticles
        ctx.save();
        ctx.translate(cx, cy + 80);
        ctx.rotate(time * 0.8);
        ctx.strokeStyle = "rgba(236, 72, 153, 0.8)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      } else if (lensId === "romantic_hearts") {
        // 3. Volumetric Romantic Hearts Particle Stream
        particles.forEach((p, idx) => {
          p.y -= p.speedY * 1.2;
          p.x += Math.cos(time + idx) * 0.8;
          if (p.y < 0) p.y = h;

          ctx.save();
          ctx.translate(p.x, p.y);
          const scale = (Math.sin(time + idx) * 0.3 + 1) * 0.8;
          ctx.scale(scale, scale);

          ctx.fillStyle = "rgba(236, 72, 153, 0.85)";
          ctx.shadowColor = "#ec4899";
          ctx.shadowBlur = 15;

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-10, -10, -20, 5, 0, 20);
          ctx.bezierCurveTo(20, 5, 10, -10, 0, 0);
          ctx.fill();
          ctx.restore();
        });

        // Soft Romantic Vignette
        const radGrad = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.7);
        radGrad.addColorStop(0, "transparent");
        radGrad.addColorStop(1, "rgba(236, 72, 153, 0.25)");
        ctx.fillStyle = radGrad;
        ctx.fillRect(0, 0, w, h);
      } else if (lensId === "beauty_glow") {
        // 4. Golden Hour Sunset & Sun Flare Filter
        const sunX = w * 0.85;
        const sunY = h * 0.15;

        // Volumetric Sun Flare Rays
        ctx.save();
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
        sunGrad.addColorStop(0, "rgba(251, 191, 36, 0.6)");
        sunGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.25)");
        sunGrad.addColorStop(1, "transparent");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, w, h);

        // Bokeh Sparkles
        particles.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(253, 230, 138, ${0.15 + Math.sin(time + i) * 0.1})`;
          ctx.fill();
        });
        ctx.restore();
      } else if (lensId === "cinematic") {
        // 5. Hollywood Anamorphic Blue Lens Flare
        ctx.save();
        const flareY = h * 0.35 + Math.sin(time) * 15;

        // Anamorphic Blue Streak
        const flareGrad = ctx.createLinearGradient(0, flareY, w, flareY);
        flareGrad.addColorStop(0, "transparent");
        flareGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.85)");
        flareGrad.addColorStop(1, "transparent");

        ctx.fillStyle = flareGrad;
        ctx.fillRect(0, flareY - 3, w, 6);

        // Letterbox Cinema Bars
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h * 0.08);
        ctx.fillRect(0, h * 0.92, w, h * 0.08);
        ctx.restore();
      } else if (lensId === "puppy_ears") {
        // 6. Cute Puppy Ears Overlay
        const headX = w / 2;
        const headY = h * 0.22;

        ctx.save();
        ctx.fillStyle = "#78350f";
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 3;

        // Left Ear
        ctx.beginPath();
        ctx.ellipse(headX - 60, headY, 20, 45, -0.4 + Math.sin(time * 2) * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Right Ear
        ctx.beginPath();
        ctx.ellipse(headX + 60, headY, 20, 45, 0.4 - Math.sin(time * 2) * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Puppy Snout
        ctx.beginPath();
        ctx.arc(headX, headY + 50, 12, 0, Math.PI * 2);
        ctx.fillStyle = "#1c1917";
        ctx.fill();
        ctx.restore();
      } else if (lensId === "fire_aura") {
        // 7. Hype Fire & Flame Particle Aura
        particles.forEach((p, idx) => {
          p.y -= p.speedY * 2;
          p.x += Math.sin(time * 2 + idx) * 1.5;
          if (p.y < h * 0.5) p.y = h;

          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(239, 68, 68, ${0.6 + Math.sin(time + idx) * 0.3})`;
          ctx.shadowColor = "#f97316";
          ctx.shadowBlur = 20;
          ctx.fill();
          ctx.restore();
        });
      } else if (lensId === "diamond_sparkle") {
        // 8. Diamond VIP Starburst Flares
        particles.slice(0, 18).forEach((p, idx) => {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(time + idx);
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 15;

          // 8-Point Diamond Star
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? p.size * 3 : p.size;
            const angle = (i * Math.PI) / 4;
            ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      } else if (lensId === "vhs_retro") {
        // 9. 90s VHS Retro Scanlines & Timestamp
        ctx.save();
        // Scanlines
        ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
        for (let y = 0; y < h; y += 4) {
          ctx.fillRect(0, y, w, 2);
        }

        // VHS Timestamp
        ctx.fillStyle = "#ef4444";
        ctx.font = "12px monospace";
        ctx.fillText("REC ● 1998-05-14", 15, 25);
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("PLAY ▷ SP", w - 90, 25);
        ctx.restore();
      } else if (lensId === "cosmic_galaxy") {
        // 10. Cosmic Galaxy Stars
        particles.forEach((p, idx) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(168, 85, 247, ${0.5 + Math.sin(time * 2 + idx) * 0.4})`;
          ctx.shadowColor = "#a855f7";
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.restore();
        });
      } else if (lensId === "beauty_smooth") {
        // 11. Hollywood Beauty Smooth & Glow
        ctx.save();
        ctx.fillStyle = "rgba(251, 207, 232, 0.08)";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (lensId === "film_noir") {
        // 12. Film Noir Grain
        ctx.save();
        ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [lensId]);

  if (lensId === "none") return null;

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none z-10 w-full h-full ${className}`}
    />
  );
}
