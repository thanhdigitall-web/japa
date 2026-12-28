import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ORIGINAL_MENU_PAGES } from '../data/menuData';

const TOTAL_PAGES = ORIGINAL_MENU_PAGES.length;
const TOTAL_SPREADS = Math.ceil(TOTAL_PAGES / 2);

export const MenuFlipbook: React.FC = () => {
  // Desktop spread index (0 => pages 1-2, 1 => pages 3-4, ...)
  const [spreadIndex, setSpreadIndex] = useState(0);
  // Mobile single-page index (0..23)
  const [mobilePageIndex, setMobilePageIndex] = useState(0);

  // 3D flip animation state
  const [desktopFlip, setDesktopFlip] = useState<'next' | 'prev' | null>(null);
  const [mobileFlip, setMobileFlip] = useState<'next' | 'prev' | null>(null);

  // Lightbox zoom modal
  const [zoomPageIndex, setZoomPageIndex] = useState<number | null>(null);
  const [zoomedIn, setZoomedIn] = useState(false);

  const flipTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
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

  const flipDesktopNext = useCallback(() => {
    if (desktopFlip || spreadIndex >= TOTAL_SPREADS - 1) return;
    setDesktopFlip('next');
    flipTimerRef.current = window.setTimeout(() => {
      setSpreadIndex((s) => Math.min(TOTAL_SPREADS - 1, s + 1));
      setDesktopFlip(null);
    }, 590);
  }, [desktopFlip, spreadIndex]);

  const flipDesktopPrev = useCallback(() => {
    if (desktopFlip || spreadIndex <= 0) return;
    setDesktopFlip('prev');
    flipTimerRef.current = window.setTimeout(() => {
      setSpreadIndex((s) => Math.max(0, s - 1));
      setDesktopFlip(null);
    }, 590);
  }, [desktopFlip, spreadIndex]);

  const flipMobileNext = useCallback(() => {
    if (mobileFlip || mobilePageIndex >= TOTAL_PAGES - 1) return;
    setMobileFlip('next');
    flipTimerRef.current = window.setTimeout(() => {
      setMobilePageIndex((p) => Math.min(TOTAL_PAGES - 1, p + 1));
      setMobileFlip(null);
    }, 400);
  }, [mobileFlip, mobilePageIndex]);

  const flipMobilePrev = useCallback(() => {
    if (mobileFlip || mobilePageIndex <= 0) return;
    setMobileFlip('prev');
    flipTimerRef.current = window.setTimeout(() => {
      setMobilePageIndex((p) => Math.max(0, p - 1));
      setMobileFlip(null);
    }, 400);
  }, [mobileFlip, mobilePageIndex]);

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

  // Desktop pages for current, next, and previous spreads
  const leftIdx = spreadIndex * 2;
  const rightIdx = Math.min(TOTAL_PAGES - 1, leftIdx + 1);
  const nextLeftIdx = Math.min(TOTAL_PAGES - 1, leftIdx + 2);
  const nextRightIdx = Math.min(TOTAL_PAGES - 1, leftIdx + 3);
  const prevLeftIdx = Math.max(0, leftIdx - 2);
  const prevRightIdx = Math.max(0, leftIdx - 1);

  // Underlying static pages during a 3D flip
  const baseLeftIdx = desktopFlip === 'prev' ? prevLeftIdx : leftIdx;
  const baseRightIdx = desktopFlip === 'next' ? nextRightIdx : rightIdx;

  // Mobile underlying page during flip
  const mobileBaseIdx =
    mobileFlip === 'next'
      ? Math.min(TOTAL_PAGES - 1, mobilePageIndex + 1)
      : mobileFlip === 'prev'
        ? Math.max(0, mobilePageIndex - 1)
        : mobilePageIndex;

  const jumpToPage = (pageIdx: number) => {
    if (desktopFlip || mobileFlip) return;
    setSpreadIndex(Math.floor(pageIdx / 2));
    setMobilePageIndex(pageIdx);
  };

  return (
    <section className="relative bg-[#0C0806] border-b border-[#D49B27]/20 py-7 sm:py-10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {/* Top Bar matching reference layout */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-3xl text-[#FFFFFF] font-semibold tracking-wide">
              Quyển menu ảnh gốc ({TOTAL_PAGES} trang)
            </h2>
            <p className="text-xs sm:text-sm text-[#B8AA99]">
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
          <div className="flex md:hidden items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={flipMobilePrev}
                disabled={mobilePageIndex <= 0 || Boolean(mobileFlip)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#140D0A] border border-white/15 text-[#E2D8C9] disabled:opacity-40 cursor-pointer rounded"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              <span className="px-2 text-[11px] font-medium text-[#E2D8C9] tabular-nums">
                {mobilePageIndex + 1} / {TOTAL_PAGES}
              </span>
              <button
                type="button"
                onClick={flipMobileNext}
                disabled={mobilePageIndex >= TOTAL_PAGES - 1 || Boolean(mobileFlip)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#140D0A] border border-white/15 text-[#E2D8C9] disabled:opacity-40 cursor-pointer rounded"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setZoomPageIndex(mobilePageIndex);
                setZoomedIn(false);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold bg-[#E0BA6F] text-[#140D0A] cursor-pointer rounded"
            >
              <Maximize2 className="w-3 h-3" />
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
              {desktopFlip === 'next' && (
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
                  {/* Back face: next left page */}
                  <div className="flipbook-face-back absolute inset-0 bg-[#120C09] overflow-hidden rounded-l-md border border-r-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[nextLeftIdx].src}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/65 to-transparent" />
                  </div>
                </div>
              )}

              {/* 3D Animated Flipping Sheet — PREV (Left -> Right) */}
              {desktopFlip === 'prev' && (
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
                  {/* Back face: previous right page */}
                  <div className="flipbook-face-back absolute inset-0 bg-[#120C09] overflow-hidden rounded-r-md border border-l-0 border-[#D49B27]/35 shadow-2xl">
                    <img
                      src={ORIGINAL_MENU_PAGES[prevRightIdx].src}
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
                    mobileFlip === 'next' ? 'animate-flip-mobile-next' : 'animate-flip-mobile-prev'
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
              {ORIGINAL_MENU_PAGES[mobilePageIndex].label} &bull; Vuốt ngang hoặc chạm mép trang để lật
            </p>
          </div>
        </div>

        {/* Quick Chapter Jump Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {ORIGINAL_MENU_PAGES.map((page, idx) => {
            const isActiveDesktop = idx === leftIdx || idx === rightIdx;
            const isActiveMobile = idx === mobilePageIndex;
            return (
              <button
                key={page.src}
                type="button"
                onClick={() => jumpToPage(idx)}
                className={`shrink-0 px-2.5 py-1 text-[11px] rounded border transition-colors cursor-pointer whitespace-nowrap ${
                  isActiveDesktop
                    ? 'md:bg-[#B91C1C] md:border-[#F7D774]/70 md:text-white md:font-semibold'
                    : 'md:bg-[#140D0A] md:border-white/10 md:text-[#B8AA99] md:hover:text-white'
                } ${
                  isActiveMobile
                    ? 'max-md:bg-[#B91C1C] max-md:border-[#F7D774]/70 max-md:text-white max-md:font-semibold'
                    : 'max-md:bg-[#140D0A] max-md:border-white/10 max-md:text-[#B8AA99]'
                }`}
              >
                {page.label.split(' (')[0]}
              </button>
            );
          })}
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
