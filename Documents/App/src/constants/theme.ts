export const COLORS = {
  darkGreen: '#174D32',
  primaryGreen: '#247A45',
  lightGreen: '#E5F1E5',
  cream: '#F8F5EC',
  white: '#FFFFFF',
  coffee: '#70452B',
  coffeeLight: '#F3EAE4',
  softRed: '#C84B4B',
  softRedBg: '#FDECEC',
  softRedBorder: '#F5C2C2',
  warning: '#B9781A',
  warningBg: '#FDF3E1',
  textPrimary: '#18241C',
  textSecondary: '#4E6155',
  textMuted: '#78887D',
  border: '#D7E2D9',
  surfaceAlt: '#F2EFE4',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#174D32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  subtle: {
    shadowColor: '#18241C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
} as const;
