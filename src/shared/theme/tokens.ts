import { Platform, ViewStyle } from 'react-native';

export interface MoneraTheme {
  isDark: boolean;
  colors: {
    brandPrimary: string;
    brandPrimaryPressed: string;
    brandTealDeep: string;
    textOnPrimary: string;
    brandMintAccent: string;
    brandMintSoft: string;
    glassSurface: string;
    glassBorder: string;
    bgCanvas: string;
    bgSurface: string;
    bgSurfaceSubtle: string;
    textPrimary: string;
    textSecondary: string;
    borderSubtle: string;
    semanticIncome: string;
    semanticIncomeSoft: string;
    semanticExpense: string;
    semanticExpenseSoft: string;
    semanticWarning: string;
    semanticWarningSoft: string;
    accentGoldCoin: string;
    /** Always-white solid chip sitting on top of the brand-colored hero, same in light & dark (DEC-016 contrast rule). */
    heroChipBg: string;
    /** Text/icon color paired with heroChipBg; kept constant since heroChipBg never changes with theme. */
    heroChipText: string;
    /** Modal/bottom-sheet backdrop scrim. */
    overlayScrim: string;
    /** Muted icon tone for secondary/inactive icons (distinct from textSecondary so it can be tuned independently). */
    iconMuted: string;
  };
  shadows: {
    card: ViewStyle;
    hero: ViewStyle;
  };
}

export const fontFamilies = {
  regular: Platform.select({ web: "'Plus Jakarta Sans', sans-serif", default: 'System' }),
  medium: Platform.select({ web: "'Plus Jakarta Sans', sans-serif", default: 'System' }),
  semiBold: Platform.select({ web: "'Plus Jakarta Sans', sans-serif", default: 'System' }),
  bold: Platform.select({ web: "'Plus Jakarta Sans', sans-serif", default: 'System' }),
} as const;

export const typography = {
  display: { fontSize: 30, lineHeight: 38, fontWeight: '800' as const, letterSpacing: -0.6 },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 17, lineHeight: 23, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '600' as const },
} as const;

export const lightTheme: MoneraTheme = {
  isDark: false,
  colors: {
    brandPrimary: '#0D9488',
    brandPrimaryPressed: '#0F766E',
    brandTealDeep: '#115E59',
    textOnPrimary: '#FFFFFF',
    brandMintAccent: '#5EEAD4',
    brandMintSoft: '#CCFBF1',
    glassSurface: 'rgba(255, 255, 255, 0.18)',
    glassBorder: 'rgba(255, 255, 255, 0.34)',
    bgCanvas: '#F3FAF9',
    bgSurface: '#FFFFFF',
    bgSurfaceSubtle: '#EAF4F3',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    borderSubtle: '#DCECE9',
    semanticIncome: '#059669',
    semanticIncomeSoft: '#D1FAE5',
    semanticExpense: '#E11D48',
    semanticExpenseSoft: '#FFE4E6',
    semanticWarning: '#D97706',
    semanticWarningSoft: '#FEF3C7',
    accentGoldCoin: '#F59E0B',
    heroChipBg: '#FFFFFF',
    heroChipText: '#0F766E',
    overlayScrim: 'rgba(15, 23, 42, 0.45)',
    iconMuted: '#94A3B8',
  },
  shadows: {
    card: Platform.select({
      web: { boxShadow: '0 4px 16px rgba(13, 148, 136, 0.06)' } as ViewStyle,
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
      },
    }) as ViewStyle,
    hero: Platform.select({
      web: { boxShadow: '0 14px 32px rgba(13, 148, 136, 0.22)' } as ViewStyle,
      default: {
        shadowColor: '#0D9488',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.24,
        shadowRadius: 18,
        elevation: 6,
      },
    }) as ViewStyle,
  },
};

export const darkTheme: MoneraTheme = {
  isDark: true,
  colors: {
    brandPrimary: '#14B8A6',
    brandPrimaryPressed: '#0D9488',
    brandTealDeep: '#0F3D39',
    textOnPrimary: '#081214',
    brandMintAccent: '#2DD4BF',
    brandMintSoft: '#134E4A',
    glassSurface: 'rgba(255, 255, 255, 0.10)',
    glassBorder: 'rgba(94, 234, 212, 0.25)',
    bgCanvas: '#081214',
    bgSurface: '#101F23',
    bgSurfaceSubtle: '#172A30',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    borderSubtle: '#1F363D',
    semanticIncome: '#34D399',
    semanticIncomeSoft: 'rgba(52, 211, 153, 0.14)',
    semanticExpense: '#FB7185',
    semanticExpenseSoft: 'rgba(251, 113, 133, 0.14)',
    semanticWarning: '#FBBF24',
    semanticWarningSoft: 'rgba(251, 191, 36, 0.14)',
    accentGoldCoin: '#FBBF24',
    heroChipBg: '#FFFFFF',
    heroChipText: '#0F766E',
    overlayScrim: 'rgba(0, 0, 0, 0.6)',
    iconMuted: '#64748B',
  },
  shadows: {
    card: Platform.select({
      web: { boxShadow: '0 4px 18px rgba(0, 0, 0, 0.28)' } as ViewStyle,
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 3,
      },
    }) as ViewStyle,
    hero: Platform.select({
      web: { boxShadow: '0 14px 32px rgba(20, 184, 166, 0.16)' } as ViewStyle,
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 18,
        elevation: 6,
      },
    }) as ViewStyle,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 9999,
} as const;
