import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'react-router';

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

const EXIT_DURATION = 150; // ms — how long exit animation plays before swap

export default function PageTransition({ children, className = '' }: PageTransitionProps) {
  const location = useLocation();

  // ─── CRITICAL FIX ───────────────────────────────────────────────────────────
  // Always keep a ref to the latest children WITHOUT adding it to effect deps.
  // If children were in the dep array, the effect would re-run when the new
  // page renders (even before the exit timer fires), immediately swapping
  // content and causing the flicker / "berkedip" effect.
  const latestChildren = useRef<React.ReactNode>(children);
  latestChildren.current = children; // synchronous — always up to date
  // ────────────────────────────────────────────────────────────────────────────

  const [displayChildren, setDisplayChildren] = useState<React.ReactNode>(children);
  const [stage, setStage] = useState<'enter' | 'idle' | 'exit'>('idle');
  const prevPath = useRef(location.pathname);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTransitioning = useRef(false);

  const clearExitTimer = useCallback(() => {
    if (exitTimer.current !== null) {
      clearTimeout(exitTimer.current);
      exitTimer.current = null;
    }
  }, []);

  useEffect(() => {
    // Only run on actual path changes
    if (location.pathname === prevPath.current) return;
    prevPath.current = location.pathname;

    // Prevent overlapping transitions
    if (isTransitioning.current) {
      clearExitTimer();
      // Instant swap if already mid-transition (e.g. user clicks fast)
      setDisplayChildren(latestChildren.current);
      setStage('enter');
      isTransitioning.current = false;
      return;
    }

    isTransitioning.current = true;

    // 1️⃣  Start exit animation (still showing OLD content from displayChildren)
    setStage('exit');

    // 2️⃣  After exit duration: swap content, then trigger enter
    exitTimer.current = setTimeout(() => {
      // Swap to new page content
      setDisplayChildren(latestChildren.current);

      // Use double-rAF: ensures React paints the new DOM before enter class is applied,
      // preventing any 1-frame flash of unstyled new content
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setStage('enter');
          isTransitioning.current = false;
        });
      });

      exitTimer.current = null;
    }, EXIT_DURATION);

    return clearExitTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]); // ← intentionally NOT including `children`

  return (
    <div
      className={`page-transition-wrapper page-transition-${stage}${className ? ` ${className}` : ''}`}
    >
      {displayChildren}
    </div>
  );
}
