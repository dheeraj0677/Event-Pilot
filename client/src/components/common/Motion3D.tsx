import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/format';

/**
 * Glowing top scroll-progress bar driven by window scroll position.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const next = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(next);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-[#4F46E5] via-[#8B5CF6] to-[#F43F5E] shadow-[0_0_12px_rgba(99,102,241,0.75)] transition-transform duration-75"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * Scroll-triggered 3D perspective entrance animation.
 */
export function Reveal3D({
  children,
  className,
  delay = 0,
  direction = 'up',
  once = true,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'right' | 'zoom';
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  const hiddenTransform: Record<string, string> = {
    up: 'perspective(1100px) translate3d(0, 40px, 0) rotateX(12deg) scale(0.96)',
    left: 'perspective(1100px) translate3d(-44px, 16px, 0) rotateY(12deg) scale(0.96)',
    right: 'perspective(1100px) translate3d(44px, 16px, 0) rotateY(-12deg) scale(0.96)',
    zoom: 'perspective(1100px) translate3d(0, 24px, -40px) scale(0.92)',
  };

  return (
    <div
      ref={ref}
      className={cn('will-change-transform', className)}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? 'perspective(1100px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) scale(1)'
          : hiddenTransform[direction],
        transition: `opacity 720ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 820ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Interactive mouse-driven 3D perspective tilt card with cursor-follow specular glare.
 */
export function TiltCard3D({
  children,
  className,
  maxTilt = 7,
  glare = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
  });
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;
    setStyle({
      transform: `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`,
      transition: 'transform 120ms ease-out',
    });
    if (glare) {
      setGlarePos({ x: px * 100, y: py * 100, active: true });
    }
  };

  const handleLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
    });
    setGlarePos((g) => ({ ...g, active: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn('relative preserve-3d', className)}
      style={style}
    >
      {children}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: glarePos.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.22), transparent 60%)`,
          }}
        />
      )}
    </div>
  );
}

/**
 * Scroll-linked vertical parallax offset (GPU transform3d).
 */
export function useScrollParallax(speed = 0.14, maxOffset = 90) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      const next = Math.max(-maxOffset, Math.min(maxOffset, y * speed));
      setOffset(next);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [speed, maxOffset]);

  return offset;
}
