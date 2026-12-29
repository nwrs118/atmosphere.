import React, { useEffect, useState } from 'react';
import { assetUrl } from '../utils/assetUrl';

interface SplashScreenProps {
  /** Total visible duration before fade-out begins (ms) */
  duration?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ duration = 650 }) => {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>('visible');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (phase === 'visible') {
      const holdTime = prefersReduced ? 200 : duration;
      const timer = window.setTimeout(() => setPhase('exiting'), holdTime);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'exiting') {
      const exitDuration = prefersReduced ? 150 : 320;
      const timer = window.setTimeout(() => setPhase('done'), exitDuration);
      return () => window.clearTimeout(timer);
    }
  }, [phase, duration]);

  if (phase === 'done') return null;

  const dismiss = () => {
    if (phase === 'visible') {
      setPhase('exiting');
    }
  };

  return (
    <div
      role="status"
      aria-label="Atmosphere"
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center transition-opacity duration-300 ease-out bg-gradient-to-b from-[#f0f7ff] via-[#e4f0fc] to-[#edf4fc] dark:from-[#071328] dark:via-[#0b1d3a] dark:to-[#071328] ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100 cursor-pointer'
      }`}
    >
      {/* Subtle atmospheric radial glow behind the logo */}
      <div
        aria-hidden="true"
        className="splash-halo pointer-events-none absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-sky-400/20 dark:bg-sky-500/20 blur-3xl"
      />

      {/* Centered Logo + Wordmark */}
      <div className="relative flex flex-col items-center gap-4 select-none">
        <img
          src={assetUrl('assets/brand/atmosphere-logo.png')}
          alt="Atmosphere"
          decoding="sync"
          fetchPriority="high"
          className="splash-logo w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_12px_32px_rgba(14,165,233,0.35)]"
        />

        <span className="splash-wordmark font-['Pacifico',cursive] text-4xl sm:text-5xl tracking-normal text-[#0c1e38] dark:text-white -rotate-2 drop-shadow-md">
          Atmosphere<span className="text-sky-500 dark:text-sky-400">.</span>
        </span>
      </div>
    </div>
  );
};
