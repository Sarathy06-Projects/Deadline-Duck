import { useWindowDimensions } from 'react-native';
import { breakpoints } from '@/theme/tokens';

export type ScreenBreakpoint = 'mobile' | 'tablet' | 'desktop';

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const breakpoint: ScreenBreakpoint =
    width >= breakpoints.desktop
      ? 'desktop'
      : width >= breakpoints.tablet
        ? 'tablet'
        : 'mobile';

  const isMobile = breakpoint === 'mobile';
  const isTablet = breakpoint === 'tablet';
  const isDesktop = breakpoint === 'desktop';
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;

  return {
    width,
    height,
    breakpoint,
    isMobile,
    isTablet,
    isDesktop,
    columns,
  };
}
