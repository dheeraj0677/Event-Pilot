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

/**
 * Smooth scroll-triggered numeric count-up animation.
 */
export function AnimatedCounter({
  target,
  suffix = '',
  duration = 1200,
  className,
}: {
  target: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const run = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setValue(Math.round(target * eased));
        if (t < 1) window.requestAnimationFrame(tick);
      };
      window.requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === 'undefined') {
      setValue(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);

  return (
    <span ref={ref} className={className}>
      {value}
      {suffix}
    </span>
  );
}

/**
 * Subtle magnetic cursor pull wrapper for buttons & pills.
 */
export function MagneticWrap({
  children,
  className,
  strength = 0.24,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setPos({ x: dx, y: dy });
  };

  const onLeave = () => setPos({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn('inline-block will-change-transform', className)}
      style={{
        transform: `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`,
        transition:
          pos.x === 0 && pos.y === 0
            ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 100ms ease-out',
      }}
    >
      {children}
    </div>
  );
}

/**
 * Scroll-linked horizontal kinetic text band that glides opposite directions as you scroll.
 */
export function ScrollKineticBand({
  items,
  direction = 1,
  className,
}: {
  items: string[];
  direction?: 1 | -1;
  className?: string;
}) {
  const [shift, setShift] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      setShift(((y * 0.16) % 240) * direction);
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
  }, [direction]);

  const repeated = [...items, ...items, ...items];

  return (
    <div className={cn('overflow-hidden whitespace-nowrap select-none', className)} aria-hidden="true">
      <div
        className="inline-flex items-center gap-10 will-change-transform"
        style={{ transform: `translate3d(${shift}px, 0, 0)` }}
      >
        {repeated.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className="font-display font-extrabold text-4xl sm:text-6xl tracking-tight text-transparent stroke-word inline-flex items-center gap-10"
          >
            <span>{label}</span>
            <span className="h-3 w-3 rounded-full bg-gradient-to-r from-indigo-500 to-rose-500 opacity-75" />
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Cursor-following ambient spotlight overlay for dark hero / showcase sections.
 */
export function CursorSpotlight({ className }: { className?: string }) {
  const [pos, setPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 40,
    active: false,
  });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      setPos({
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
        active: true,
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 transition-opacity duration-500', className)}
      style={{
        opacity: pos.active ? 1 : 0,
        background: `radial-gradient(520px circle at ${pos.x}% ${pos.y}%, rgba(99,102,241,0.22), transparent 60%)`,
      }}
    />
  );
}

/**
 * Scroll-normalized progress value (0 → 1) for the first viewport height.
 */
export function useHeroScrollRatio() {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const h = Math.max(480, window.innerHeight * 0.85);
      setRatio(Math.min(1, Math.max(0, window.scrollY / h)));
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
  }, []);

  return ratio;
}

/**
 * Floating animated Back-to-Top button that appears smoothly after scrolling down.
 */
export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      setVisible(window.scrollY > 420);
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
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={cn(
        'fixed bottom-6 right-6 z-40 h-11 w-11 rounded-2xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-500/35 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95',
        visible
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-4 scale-75 pointer-events-none'
      )}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </button>
  );
}
