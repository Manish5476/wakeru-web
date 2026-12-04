import { useEffect, useMemo, useState } from 'react';

export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export const breakpoints: Record<Breakpoint, number> = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

export type ResponsiveValue<T> = T | { [key in Breakpoint]?: T };

export interface ResponsiveInfo {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWideScreen: boolean;
  isPortrait: boolean;
  isLandscape: boolean;
  breakpoint: Breakpoint;
  fontSize: number;
  scale: number;
}

export function useResponsive(): ResponsiveInfo {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return useMemo(() => {
    const { width, height } = size;
    let breakpoint: Breakpoint = 'sm';
    if (width >= breakpoints['2xl']) breakpoint = '2xl';
    else if (width >= breakpoints.xl) breakpoint = 'xl';
    else if (width >= breakpoints.lg) breakpoint = 'lg';
    else if (width >= breakpoints.md) breakpoint = 'md';

    return {
      width,
      height,
      isMobile: width < breakpoints.md,
      isTablet: width >= breakpoints.md && width < breakpoints.lg,
      isDesktop: width >= breakpoints.lg,
      isWideScreen: width >= breakpoints.xl,
      isPortrait: height > width,
      isLandscape: width > height,
      breakpoint,
      fontSize: width < breakpoints.md ? 14 : 16,
      scale: Math.min(width / 375, 1.5),
    };
  }, [size]);
}

export function resolveResponsive<T>(
  value: ResponsiveValue<T>,
  breakpoint: Breakpoint,
): T {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const bpOrder: Breakpoint[] = ['sm', 'md', 'lg', 'xl', '2xl'];
    const currentIndex = bpOrder.indexOf(breakpoint);
    const map = value as Partial<Record<Breakpoint, T>>;

    for (let i = currentIndex; i >= 0; i -= 1) {
      const bp = bpOrder[i];
      if (map[bp] !== undefined) {
        return map[bp] as T;
      }
    }
  }
  return value as T;
}
