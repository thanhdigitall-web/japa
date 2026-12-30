import React from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import type { PageRoute } from '../types';
import { SeigaihaCornerWaves } from './FanpageMotifs';
import { MenuFlipbook } from './MenuFlipbook';

interface MenuBookPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const MenuBookPage: React.FC<MenuBookPageProps> = ({ onNavigate }) => {
  const goOrder = () => {
    onNavigate('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen pt-20 pb-20 bg-[#0A0605]">
      {/* Compact Header Banner */}
      <section className="bg-japa-wood border-b border-[#D49B27]/20 py-4 sm:py-6 relative overflow-hidden">
        <SeigaihaCornerWaves className="w-64 h-40 absolute right-0 bottom-0 opacity-45" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <h1 className="font-display text-xl sm:text-4xl text-[#FFFFFF] leading-tight flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            <span>Thực Đơn</span>
            <span className="font-script text-gold-foil text-2xl sm:text-5xl font-bold">
              JAPA
            </span>
          </h1>

          <button
            type="button"
            onClick={goOrder}
            className="hidden md:inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFFFF] text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Đặt Món Ngay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Interactive 24-Page 3D Flipbook */}
      <MenuFlipbook />

      {/* Bottom CTA to Online Ordering Page */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 text-center space-y-3">
        <p className="text-[12px] leading-relaxed text-balance sm:text-sm sm:leading-normal text-[#B8AA99]">
          Đã chọn được món yêu thích từ quyển thực đơn gốc?
        </p>
        <button
          type="button"
          onClick={goOrder}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFFFF] text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] sm:tracking-[0.16em] whitespace-nowrap transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Chuyển Sang Trang Đặt Món</span>
          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
};
