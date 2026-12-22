'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Larger display wordmark whose black ink slowly blooms outward from the center
 * in an oval shape once scrolled into view, so visitors clearly watch it come alive.
 */
export function InkFillWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sharedClass =
    'block font-display font-extrabold text-[12.5vw] sm:text-[104px] md:text-[138px] leading-[1.12] tracking-normal text-balance py-[0.22em] px-[0.06em]';

  return (
    <div ref={ref} className="relative inline-block select-none mb-2 sm:mb-4" aria-hidden="true">
      {/* Base faint hollow outline — identical box metrics as ink layer */}
      <span className={`brand-outline-title ${sharedClass}`}>{text}</span>

      {/* Solid black ink blooming slowly from the exact center in an oval shape */}
      <span
        className={`pointer-events-none absolute inset-0 text-[#12151a] ${sharedClass} ${
          visible ? 'ink-oval-spread' : 'opacity-0'
        }`}
        style={{
          clipPath: visible ? undefined : 'ellipse(0% 0% at 50% 50%)',
        }}
      >
        {text}
      </span>
    </div>
  );
}
