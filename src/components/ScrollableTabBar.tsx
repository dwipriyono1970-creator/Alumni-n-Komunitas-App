import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SliderTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
}

interface ScrollableTabBarProps<T extends string> {
  tabs: SliderTabItem<T>[];
  activeTab: T;
  onSelect: (tab: T) => void;
  ariaLabel?: string;
}

export function ScrollableTabBar<T extends string>({
  tabs,
  activeTab,
  onSelect,
  ariaLabel = 'Menu Navigasi Panel',
}: ScrollableTabBarProps<T>) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => checkScroll());
    ro.observe(el);
    window.addEventListener('resize', checkScroll);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, tabs.length]);

  const scrollByAmount = (delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div
      className="flex items-center gap-1.5 rounded-2xl bg-stone-100 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-1.5"
      role="tablist"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        onClick={() => scrollByAmount(-170)}
        disabled={!canLeft}
        aria-label="Geser menu ke kiri"
        className={`cursor-pointer shrink-0 w-9 min-h-[42px] rounded-xl flex items-center justify-center border transition-colors ${
          canLeft
            ? 'bg-white dark:bg-zinc-800 border-stone-200 dark:border-zinc-700 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-zinc-700 shadow-xs'
            : 'bg-transparent border-transparent text-stone-300 dark:text-zinc-700 cursor-default'
        }`}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={(e) => {
                onSelect(tab.id);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
              className={`cursor-pointer min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-teal-800 text-white shadow-xs'
                  : 'text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => scrollByAmount(170)}
        disabled={!canRight}
        aria-label="Geser menu ke kanan"
        className={`cursor-pointer shrink-0 w-9 min-h-[42px] rounded-xl flex items-center justify-center border transition-colors ${
          canRight
            ? 'bg-white dark:bg-zinc-800 border-stone-200 dark:border-zinc-700 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-zinc-700 shadow-xs'
            : 'bg-transparent border-transparent text-stone-300 dark:text-zinc-700 cursor-default'
        }`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
