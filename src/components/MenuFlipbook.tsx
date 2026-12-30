import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ORIGINAL_MENU_PAGES } from '../data/menuData';

const TOTAL_PAGES = ORIGINAL_MENU_PAGES.length;
const TOTAL_SPREADS = Math.ceil(TOTAL_PAGES / 2);

const CHAPTER_THUMBS: string[] = [
  '/assets/dishes/banh-xep-nhat.jpg',
  '/assets/dishes/sashimi-ca-hoi.jpg',
  '/assets/dishes/sashimi-so-do.jpg',
  '/assets/dishes/set-sashimi-1.jpg',
  '/assets/dishes/set-sashimi-dac-biet.jpg',
  '/assets/dishes/combo-2-nguoi.jpg',
  '/assets/dishes/samurai-bowl.jpg',
  '/assets/dishes/cuon-japa-dac-biet.jpg',
  '/assets/dishes/set-gunkan-aburi.jpg',
  '/assets/dishes/nigiri-so-diep-nhat.jpg',
  '/assets/dishes/california-roll.jpg',
  '/assets/dishes/wagyu-a5-steak.jpg',
  '/assets/dishes/combo-nuong-hoang-gia.jpg',
  '/assets/dishes/bo-aukobe-steak.jpg',
  '/assets/moments/moment-4.jpg',
  '/assets/dishes/sun-ga-chien-mam.jpg',
  '/assets/dishes/combo-xien-nuong.jpg',
  '/assets/dishes/salad-ca-hoi.jpg',
  '/assets/dishes/noodles-rice-thumb.png',
  '/assets/dishes/dessert-thumb.png',
  '/assets/dishes/cocktail-thumb.png',
  '/assets/dishes/drink-sapporo-draft.jpg',
  '/assets/dishes/drink-sake.jpg',
  '/assets/dishes/sushi-bar-chefs.jpg',
];

export const MenuFlipbook: React.FC = () => {
  // Desktop spread index (0 => pages 1-2, 1 => pages 3-4, ...)
  const [spreadIndex, setSpreadIndex] = useState(0);
  // Mobile single-page index (0..23)
  const [mobilePageIndex, setMobilePageIndex] = useState(0);

  // 3D flip animation state (supports both adjacent flips and direct chapter jumps)
  const [desktopFlip, setDesktopFlip] = useState<{
    dir: 'next' | 'prev';
    targetSpread: number;
  } | null>(null);
  const [mobileFlip, setMobileFlip] = useState<{
    dir: 'next' | 'prev';
    targetPage: number;
  } | null>(null);

  // Lightbox zoom modal
  const [zoomPageIndex, setZoomPageIndex] = useState<number | null>(null);
  const [zoomedIn, setZoomedIn] = useState(false);

  const flipTimerRef = useRef<number | null>(null);
  const railAnimRafRef = useRef<number>(0);
  const touchStartXRef = useRef<number | null>(null);
  const chapterRailRef = useRef<HTMLDivElement | null>(null);
  const chapterCardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  // Custom 60fps rAF horizontal glide (works smoothly even when Windows reduces native smooth-scroll)
  const smoothScrollRailTo = useCallback((rawTargetLeft: number, durationMs = 460) => {
    const rail = chapterRailRef.current;
    if (!rail) return;
    if (railAnimRafRef.current) {
      window.cancelAnimationFrame(railAnimRafRef.current);
      railAnimRafRef.current = 0;
    }

    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const targetLeft = Math.min(maxScroll, Math.max(0, rawTargetLeft));
    const startLeft = rail.scrollLeft;
    const delta = targetLeft - startLeft;
    if (Math.abs(delta) < 1) return;

    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const ease = 1 - Math.pow(1 - t, 3);
      rail.scrollLeft = startLeft + delta * ease;
      if (t < 1) {
        railAnimRafRef.current = window.requestAnimationFrame(step);
      } else {
        railAnimRafRef.current = 0;
      }
    };
    railAnimRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const scrollChapterRail = (dir: -1 | 1) => {
    const rail = chapterRailRef.current;
    if (!rail) return;
    smoothScrollRailTo(rail.scrollLeft + dir * 380, 440);
  };

  // Auto-glide thumbnail rail so active page cards stay centered in view when flipping
  const activeDisplaySpread = desktopFlip ? desktopFlip.targetSpread : spreadIndex;
  const activeDisplayMobilePage = mobileFlip ? mobileFlip.targetPage : mobilePageIndex;

  useEffect(() => {
    const updateRailAndIndicator = () => {
      const rail = chapterRailRef.current;
      if (!rail) return;

      const isDesktop = window.innerWidth >= 768;
      if (isDesktop) {
        const leftCard = chapterCardRefs.current[activeDisplaySpread * 2];
        const rightCard =
          chapterCardRefs.current[Math.min(TOTAL_PAGES - 1, activeDisplaySpread * 2 + 1)];
        if (!leftCard) return;
        const groupLeft = leftCard.offsetLeft;
        const groupRight = (rightCard ?? leftCard).offsetLeft + (rightCard ?? leftCard).offsetWidth;
        const groupCenter = (groupLeft + groupRight) / 2;

        setIndicator({
          left: groupLeft - 4,
          width: groupRight - groupLeft + 8,
          opacity: 1,
        });
        smoothScrollRailTo(groupCenter - rail.clientWidth / 2, 520);
      } else {
        const activeCard = chapterCardRefs.current[activeDisplayMobilePage];
        if (!activeCard) return;
        const cardCenter = activeCard.offsetLeft + activeCard.offsetWidth / 2;

        setIndicator({
          left: activeCard.offsetLeft - 3,
          width: activeCard.offsetWidth + 6,
          opacity: 1,
        });
        smoothScrollRailTo(cardCenter - rail.clientWidth / 2, 460);
      }
    };

    updateRailAndIndicator();
    window.addEventListener('resize', updateRailAndIndicator);
    return () => window.removeEventListener('resize', updateRailAndIndicator);
  }, [activeDisplaySpread, activeDisplayMobilePage, smoothScrollRailTo]);

  // Clear timers & rAF on unmount
  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      if (railAnimRafRef.current) window.cancelAnimationFrame(railAnimRafRef.current);
    };
  }, []);

  // Preload adjacent spread images for zero-flash page turning
  useEffect(() => {
    const indicesToPreload = [
      (spreadIndex + 1) * 2,
      (spreadIndex + 1) * 2 + 1,
      (spreadIndex - 1) * 2,
      (spreadIndex - 1) * 2 + 1,
      mobilePageIndex + 1,
      mobilePageIndex - 1,
    ];
    indicesToPreload.forEach((idx) => {
      if (idx >= 0 && idx < TOTAL_PAGES) {
        const img = new Image();
        img.src = ORIGINAL_MENU_PAGES[idx].src;
      }
    });
  }, [spreadIndex, mobilePageIndex]);

  const triggerDesktopFlip = useCallback(
    (targetSpread: number) => {
      if (desktopFlip || targetSpread === spreadIndex) return;
      const clamped = Math.max(0, Math.min(TOTAL_SPREADS - 1, targetSpread));
      if (clamped === spreadIndex) return;
      const dir: 'next' | 'prev' = clamped > spreadIndex ? 'next' : 'prev';
      setDesktopFlip({ dir, targetSpread: clamped });
      flipTimerRef.current = window.setTimeout(() => {
        setSpreadIndex(clamped);
        setDesktopFlip(null);
      }, 590);
    },
    [desktopFlip, spreadIndex]
  );

  const flipDesktopNext = useCallback(() => {
    triggerDesktopFlip(spreadIndex + 1);
  }, [triggerDesktopFlip, spreadIndex]);

  const flipDesktopPrev = useCallback(() => {
    triggerDesktopFlip(spreadIndex - 1);
  }, [triggerDesktopFlip, spreadIndex]);

  const triggerMobileFlip = useCallback(
    (targetPage: number) => {
      if (mobileFlip || targetPage === mobilePageIndex) return;
      const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, targetPage));
      if (clamped === mobilePageIndex) return;
      const dir: 'next' | 'prev' = clamped > mobilePageIndex ? 'next' : 'prev';
      setMobileFlip({ dir, targetPage: clamped });
      flipTimerRef.current = window.setTimeout(() => {
        setMobilePageIndex(clamped);
        setMobileFlip(null);
      }, 400);
    },
    [mobileFlip, mobilePageIndex]
  );

  const flipMobileNext = useCallback(() => {
    triggerMobileFlip(mobilePageIndex + 1);
  }, [triggerMobileFlip, mobilePageIndex]);

  const flipMobilePrev = useCallback(() => {
    triggerMobileFlip(mobilePageIndex - 1);
  }, [triggerMobileFlip, mobilePageIndex]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (zoomPageIndex !== null) {
        if (e.key === 'Escape') {
          setZoomPageIndex(null);
          setZoomedIn(false);
        } else if (e.key === 'ArrowRight') {
          setZoomPageIndex((p) => (p === null ? null : Math.min(TOTAL_PAGES - 1, p + 1)));
          setZoomedIn(false);
        } else if (e.key === 'ArrowLeft') {
          setZoomPageIndex((p) => (p === null ? null : Math.max(0, p - 1)));
          setZoomedIn(false);
        }
        return;
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        if (window.innerWidth >= 768) flipDesktopNext();
        else flipMobileNext();
      } else if (e.key === 'ArrowLeft') {
        if (window.innerWidth >= 768) flipDesktopPrev();
        else flipMobilePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomPageIndex, flipDesktopNext, flipDesktopPrev, flipMobileNext, flipMobilePrev]);

  // Desktop pages for current and flip target spreads
  const leftIdx = spreadIndex * 2;
  const rightIdx = Math.min(TOTAL_PAGES - 1, leftIdx + 1);
  const targetLeftIdx = desktopFlip ? desktopFlip.targetSpread * 2 : leftIdx;
  const targetRightIdx = desktopFlip
    ? Math.min(TOTAL_PAGES - 1, desktopFlip.targetSpread * 2 + 1)
    : rightIdx;

  // Highlight indices in carousel (update immediately when flip starts)
  const activeLeftIdx = activeDisplaySpread * 2;
  const activeRightIdx = Math.min(TOTAL_PAGES - 1, activeLeftIdx + 1);

  // Underlying static pages during a 3D flip
  const baseLeftIdx = desktopFlip?.dir === 'prev' ? targetLeftIdx : leftIdx;
  const baseRightIdx = desktopFlip?.dir === 'next' ? targetRightIdx : rightIdx;

  // Mobile underlying page during flip
  const mobileBaseIdx = mobileFlip ? mobileFlip.targetPage : mobilePageIndex;

  const jumpToPage = (pageIdx: number) => {
    if (window.innerWidth >= 768) {
      triggerDesktopFlip(Math.floor(pageIdx / 2));
      setMobilePageIndex(pageIdx);
    } else {
      triggerMobileFlip(pageIdx);
      setSpreadIndex(Math.floor(pageIdx / 2));
    }
  };

  return (
    <section className="relative bg-[#0C0806] border-b border-[#D49B27]/20 py-7 sm:py-10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {/* Visual Category Thumbnail Carousel — placed right at top above heading */}
        <div className="relative">
          <button
            type="button"
            onClick={() => scrollChapterRail(-1)}
            aria-label="Cuộn sang trái"
            className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-10 w-9 h-9 rounded-full bg-[#1C120D]/95 hover:bg-[#B91C1C] border border-[#D49B27]/55 text-[#F7D774] hover:text-white items-center justify-center shadow-xl shadow-black/70 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={chapterRailRef}
            className="relative flex items-stretch gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar py-2 px-1 sm:px-6"
          >
            {/* Smoothly Gliding Active Highlight Frame */}
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                width: `${indicator.width}px`,
                opacity: indicator.opacity,
                transition:
                  'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), width 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease',
              }}
              className="pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-2xl bg-[#2A0E0C]/90 border-2 border-[#D93829] shadow-[0_0_24px_rgba(217,56,41,0.38)] will-change-transform"
            />

            {ORIGINAL_MENU_PAGES.map((page, idx) => {
              const isActiveDesktop = idx === activeLeftIdx || idx === activeRightIdx;
              const isActiveMobile = idx === activeDisplayMobilePage;
              const [numPart, rawTitle] = page.label.split(' · ');
              const cleanTitle = (rawTitle ?? page.label).split(' (')[0];
              const thumbSrc = CHAPTER_THUMBS[idx] ?? page.src;

              return (
                <button
                  key={page.src}
                  ref={(el) => {
                    chapterCardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => jumpToPage(idx)}
                  className={`group relative z-10 shrink-0 w-[104px] sm:w-[132px] rounded-xl p-2 flex flex-col items-center gap-2 border transition-colors duration-300 cursor-pointer text-center ${
                    isActiveDesktop
                      ? 'md:bg-transparent md:border-transparent'
                      : 'md:bg-[#150E0B] md:border-[#D49B27]/20 md:hover:border-[#F7D774]/55'
                  } ${
                    isActiveMobile
                      ? 'max-md:bg-transparent max-md:border-transparent'
                      : 'max-md:bg-[#150E0B] max-md:border-[#D49B27]/20'
                  }`}
                >
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-[#0A0605]">
                    <img
                      src={thumbSrc}
                      alt={cleanTitle}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 text-[9px] font-mono font-bold bg-black/75 text-[#F7D774] rounded">
                      {numPart}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] leading-snug sm:text-xs sm:leading-tight font-medium line-clamp-2 ${
                      isActiveDesktop ? 'md:text-[#FDE68A]' : 'md:text-[#E2D8C9] md:group-hover:text-white'
                    } ${isActiveMobile ? 'max-md:text-[#FDE68A]' : 'max-md:text-[#E2D8C9]'}`}
                  >
                    {cleanTitle}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollChapterRail(1)}
            aria-label="Cuộn sang phải"
            className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 z-10 w-9 h-9 rounded-full bg-[#1C120D]/95 hover:bg-[#B91C1C] border border-[#D49B27]/55 text-[#F7D774] hover:text-white items-center justify-center shadow-xl shadow-black/70 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Top Bar matching reference layout */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-4">
          <div className="hidden md:block space-y-1">
            <h2 className="font-display text-lg sm:text-3xl text-[#FFFFFF] font-semibold tracking-wide leading-snug sm:leading-normal">
              Quyển menu ảnh gốc ({TOTAL_PAGES} trang)
            </h2>
            <p className="text-[12px] leading-relaxed sm:text-sm sm:leading-normal text-[#B8AA99]">
              Nhấn vào mép trang hoặc nút điều hướng để lật xem từng trang như menu thật.
            </p>
          </div>

          {/* Desktop Controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={flipDesktopPrev}
              disabled={spreadIndex <= 0 || Boolean(desktopFlip)}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#140D0A] border border-white/15 hover:border-[#F7D774]/70 text-[#E2D8C9] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer rounded"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trang trước</span>
            </button>

            <span className="px-3 py-2 text-xs font-medium text-[#E2D8C9] tabular-nums">
              Trang {leftIdx + 1} – {rightIdx + 1} / {TOTAL_PAGES}
            </span>

            <button
              type="button"
              onClick={flipDesktopNext}
              disabled={spreadIndex >= TOTAL_SPREADS - 1 || Boolean(desktopFlip)}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-[#140D0A] border border-white/15 hover:border-[#F7D774]/70 text-[#E2D8C9] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer rounded"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setZoomPageIndex(leftIdx);
                setZoomedIn(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#E0BA6F] hover:bg-[#F0CF86] text-[#140D0A] transition-colors cursor-pointer rounded"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Phóng to</span>
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={flipMobilePrev}
                disabled={mobilePageIndex <= 0 || Boolean(mobileFlip)}
                className="inline-flex items-center gap-0.5 px-2 py-1.5 text-[11px] leading-none font-medium whitespace-nowrap shrink-0 bg-[#140D0A] border border-white/15 text-[#E2D8C9] disabled:opacity-40 cursor-pointer rounded"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Trước</span>
              </button>
              <span className="px-1.5 text-[11px] leading-none font-medium whitespace-nowrap shrink-0 text-[#E2D8C9] tabular-nums">
                {mobilePageIndex + 1} / {TOTAL_PAGES}
              </span>
              <button
                type="button"
                onClick={flipMobileNext}
                disabled={mobilePageIndex >= TOTAL_PAGES - 1 || Boolean(mobileFlip)}
                className="inline-flex items-center gap-0.5 px-2 py-1.5 text-[11px] leading-none font-medium whitespace-nowrap shrink-0 bg-[#140D0A] border border-white/15 text-[#E2D8C9] disabled:opacity-40 cursor-pointer rounded"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setZoomPageIndex(mobilePageIndex);
                setZoomedIn(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] leading-none font-semibold whitespace-nowrap shrink-0 bg-[#E0BA6F] text-[#140D0A] cursor-pointer rounded"
            >
              <Maximize2 className="w-3 h-3 shrink-0" />
              <span>Phóng to</span>
            </button>
          </div>
        </div>

        {/* ==================== DESKTOP 2-PAGE 3D FLIPBOOK (>= 768px) ==================== */}
        <div className="hidden md:block rounded-xl border border-[#D49B27]/20 bg-[#0A0605] p-5 lg:p-8 shadow-2xl shadow-black/75">
          <div className="flipbook-stage relative max-w-5xl mx-auto">
            {/* Open Book Container */}
            <div className="relative grid grid-cols-2 rounded-lg overflow-visible shadow-[0_24px_65px_rgba(0,0,0,0.9)]">
              {/* Static Base Left Page */}
              <div
                onClick={flipDesktopPrev}
                title={spreadIndex > 0 ? 'Nhấn để lật trang trước' : undefined}
                className={`relative aspect-[3/4.2] bg-[#120C09] overflow-hidden rounded-l-md border border-r-0 border-[#D49B27]/25 select-none ${
                  spreadIndex > 0 ? 'cursor-pointer group' : ''
                }`}
              >
                <img
                  src={ORIGINAL_MENU_PAGES[baseLeftIdx].src}
                  alt={ORIGINAL_MENU_PAGES[baseLeftIdx].label}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
                {/* Realistic Center Spine Shadow */}
                <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/70 via-black/25 to-transparent" />
                {/* Top-right Zoom Pill inside left page */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoomPageIndex(leftIdx);
                    setZoomedIn(false);
                  }}
                  className="absolute top-3 right-3 z-10 px-2.5 py-1 text-[11px] font-medium bg-black/70 hover:bg-[#E0BA6F] text-[#FAF5EC] hover:text-[#140D0A] border border-white/15 rounded transition-colors cursor-pointer"
                >
                  Phóng to
                </button>
                {/* Subtle left-edge hover hint */}
                {spreadIndex > 0 && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-[#F7D774]/18 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center pl-2">
                    <span className="w-7 h-7 rounded-full bg-black/65 border border-[#F7D774]/50 flex items-center justify-center text-[#F7D774]">
                      <ChevronLeft className="w-4 h-4" />
                    </span>
                  </div>
                )}
              </div>

              {/* Static Base Right Page */}
              <div
                onClick={flipDesktopNext}
                title={spreadIndex < TOTAL_SPREADS - 1 ? 'Nhấn để lật trang sau' : undefined}
                className={`relative aspect-[3/4.2] bg-[#120C09] overflow-hidden rounded-r-md border border-l-0 border-[#D49B27]/25 select-none ${
                  spreadIndex < TOTAL_SPREADS - 1 ? 'cursor-pointer group' : ''
                }`}
              >
                <img
                  src={ORIGINAL_MENU_PAGES[baseRightIdx].src}
                  alt={ORIGINAL_MENU_PAGES[baseRightIdx].label}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
                {/* Realistic Center Spine Shadow */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
                {/* Top-right Zoom Pill inside right page */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoomPageIndex(rightIdx);
                    setZoomedIn(false);
                  }}
                  className="absolute top-3 right-3 z-10 px-2.5 py-1 text-[11px] font-medium bg-black/70 hover:bg-[#E0BA6F] text-[#FAF5EC] hover:text-[#140D0A] border border-white/15 rounded transition-colors cursor-pointer"
                >
                  Phóng to
                </button>
                {/* Subtle right-edge hover hint */}
                {spreadIndex < TOTAL_SPREADS - 1 && (
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-[#F7D774]/18 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end pr-2">
                    <span className="w-7 h-7 rounded-full bg-black/65 border border-[#F7D774]/50 flex items-center justify-center text-[#F7D774]">
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                )}
              </div>

              {/* Center Book Binding Crease */}
              <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-black/80 z-20" />

              {/* 3D Animated Flipping Sheet — NEXT (Right -> Left) */}
              {desktopFlip?.dir === 'next' && (
                <div className="flipbook-sheet animate-flip-next pointer-events-none absolute top-0 bottom-0 left-1/2 w-1/2 z-30">
                  {/* Front face: current right page */}
                  <div className="flipbook-face absolute inset-0 bg-[#120C09] overflow-hidden rounded-r-md border border-l-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[rightIdx].src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/65 to-transparent" />
                  </div>
                  {/* Back face: target left page */}
                  <div className="flipbook-face-back absolute inset-0 bg-[#120C09] overflow-hidden rounded-l-md border border-r-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[targetLeftIdx].src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/65 to-transparent" />
                  </div>
                </div>
              )}

              {/* 3D Animated Flipping Sheet — PREV (Left -> Right) */}
              {desktopFlip?.dir === 'prev' && (
                <div className="flipbook-sheet animate-flip-prev pointer-events-none absolute top-0 bottom-0 left-0 w-1/2 z-30">
                  {/* Front face: current left page */}
                  <div className="flipbook-face absolute inset-0 bg-[#120C09] overflow-hidden rounded-l-md border border-r-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[leftIdx].src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/65 to-transparent" />
                  </div>
                  {/* Back face: target right page */}
                  <div className="flipbook-face-back absolute inset-0 bg-[#120C09] overflow-hidden rounded-r-md border border-l-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[targetRightIdx].src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/65 to-transparent" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ==================== MOBILE 1-PAGE 3D FLIPBOOK (< 768px) ==================== */}
        <div
          className="md:hidden rounded-xl border border-[#D49B27]/20 bg-[#0A0605] p-3 shadow-2xl"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = touchStartXRef.current;
            const endX = e.changedTouches[0]?.clientX ?? null;
            touchStartXRef.current = null;
            if (startX === null || endX === null) return;
            const dx = endX - startX;
            if (dx < -40) flipMobileNext();
            else if (dx > 40) flipMobilePrev();
          }}
        >
          <div className="flipbook-stage relative max-w-sm mx-auto">
            <div className="relative aspect-[3/4.2] bg-[#120C09] rounded-md overflow-hidden border border-[#D49B27]/25">
              {/* Base page */}
              <img
                src={ORIGINAL_MENU_PAGES[mobileBaseIdx].src}
                alt={ORIGINAL_MENU_PAGES[mobileBaseIdx].label}
                className="w-full h-full object-cover"
              />

              {/* Animated flipping sheet on mobile */}
              {mobileFlip && (
                <div
                  className={`pointer-events-none absolute inset-0 bg-[#120C09] shadow-2xl ${
                    mobileFlip.dir === 'next' ? 'animate-flip-mobile-next' : 'animate-flip-mobile-prev'
                  }`}
                >
                  <img
                    src={ORIGINAL_MENU_PAGES[mobilePageIndex].src}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Left & Right Tap Zones */}
              <button
                type="button"
                aria-label="Trang trước"
                onClick={flipMobilePrev}
                className="absolute inset-y-0 left-0 w-1/3 z-10 cursor-pointer"
              />
              <button
                type="button"
                aria-label="Trang sau"
                onClick={flipMobileNext}
                className="absolute inset-y-0 right-0 w-1/3 z-10 cursor-pointer"
              />
            </div>
            <p className="text-center text-[11px] text-[#9C8F7E] mt-2">
              {ORIGINAL_MENU_PAGES[mobilePageIndex].label}
            </p>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Lightbox */}
      {zoomPageIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/94 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
          onClick={() => {
            setZoomPageIndex(null);
            setZoomedIn(false);
          }}
        >
          <div
            className="w-full max-w-6xl mx-auto flex items-center justify-between gap-3 pb-3 border-b border-[#D49B27]/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="font-display text-base sm:text-xl text-[#F7D774] truncate">
                {ORIGINAL_MENU_PAGES[zoomPageIndex].label}
              </p>
              <p className="text-[11px] text-[#B8AA99]">
                Trang {zoomPageIndex + 1} / {TOTAL_PAGES} &bull; Chạm vào ảnh để phóng to / thu nhỏ
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomedIn((z) => !z)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D49B27]/45 text-[#FDE68A] hover:bg-[#D49B27] hover:text-[#0A0605] cursor-pointer rounded"
              >
                {zoomedIn ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                <span className="hidden sm:inline">{zoomedIn ? 'Thu nhỏ' : 'Phóng to'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomPageIndex(null);
                  setZoomedIn(false);
                }}
                aria-label="Đóng"
                className="p-2 border border-[#D49B27]/45 text-[#F7D774] hover:bg-[#B91C1C] hover:text-white cursor-pointer rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 w-full max-w-6xl mx-auto flex items-center justify-center gap-2 sm:gap-4 my-3 min-h-0 overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setZoomPageIndex((p) => (p === null ? 0 : Math.max(0, p - 1)));
                setZoomedIn(false);
              }}
              disabled={zoomPageIndex <= 0}
              className="p-2.5 sm:p-3 bg-[#140D0A] border border-[#D49B27]/40 text-[#F7D774] hover:bg-[#B91C1C] hover:text-white disabled:opacity-35 cursor-pointer shrink-0 rounded"
              aria-label="Trang trước"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 h-full flex items-center justify-center overflow-auto">
              <img
                src={ORIGINAL_MENU_PAGES[zoomPageIndex].src}
                alt={ORIGINAL_MENU_PAGES[zoomPageIndex].label}
                onClick={() => setZoomedIn((z) => !z)}
                className={`border border-[#D49B27]/35 shadow-2xl transition-transform duration-300 cursor-zoom-in ${
                  zoomedIn
                    ? 'max-h-none w-auto scale-100 sm:scale-125 cursor-zoom-out'
                    : 'max-h-[76vh] max-w-full object-contain'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setZoomPageIndex((p) => (p === null ? 0 : Math.min(TOTAL_PAGES - 1, p + 1)));
                setZoomedIn(false);
              }}
              disabled={zoomPageIndex >= TOTAL_PAGES - 1}
              className="p-2.5 sm:p-3 bg-[#140D0A] border border-[#D49B27]/40 text-[#F7D774] hover:bg-[#B91C1C] hover:text-white disabled:opacity-35 cursor-pointer shrink-0 rounded"
              aria-label="Trang sau"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
