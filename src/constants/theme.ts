export const colors = {
  // Primary - Deep Blue/Indigo
  indigo: {
    900: '#1a1b3a',
    800: '#252754',
    700: '#31356e',
    600: '#4347a0',
    500: '#5558c8',
    400: '#7577d4',
    300: '#9b9de0',
    200: '#c2c3ec',
    100: '#e0e1f5',
    50: '#f0f0fa',
  },

  // Cool Slate
  slate: {
    900: '#1e293b',
    800: '#334155',
    700: '#475569',
    600: '#64748b',
    500: '#94a3b8',
    400: '#cbd5e1',
    300: '#e2e8f0',
    200: '#eef2f7',
    100: '#f5f7fa',
    50: '#f8fafc',
  },

  // Cool Stone
  stone: {
    900: '#292524',
    800: '#44403c',
    700: '#57534e',
    600: '#78716c',
    500: '#a8a29e',
    400: '#d6d3d1',
    300: '#e7e5e3',
    200: '#f0eeec',
    100: '#f7f6f5',
    50: '#fafaf9',
  },

  // Amber (Warnings, caution)
  amber: {
    900: '#6B3A00',
    800: '#8C4E00',
    700: '#AD6200',
    600: '#CC7700',
    500: '#E8920F',
    400: '#F5A623',
    300: '#FBBD5E',
    200: '#FCDDA0',
    100: '#FEF0D0',
    50: '#FFF9ED',
  },

  // Red (Deadly, danger)
  danger: {
    900: '#5C1A1A',
    800: '#7A2424',
    700: '#992E2E',
    600: '#B93B3B',
    500: '#D14545',
    400: '#E06060',
    300: '#EB8C8C',
    200: '#F4B8B8',
    100: '#FBE0E0',
    50: '#FEF2F2',
  },

  // Neutrals
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: {
    900: '#2D2D2D',
    800: '#404040',
    700: '#555555',
    600: '#6B6B6B',
    500: '#8A8A8A',
    400: '#A3A3A3',
    300: '#BFBFBF',
    200: '#D9D9D9',
    100: '#EFEFEF',
    50: '#F7F7F7',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
  '4xl': 64,
} as const;

export const borderRadius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
} as const;

export const edibility = {
  choice: colors.indigo[600],
  edible: colors.indigo[400],
  caution: colors.amber[500],
  toxic: colors.danger[500],
  deadly: colors.danger[800],
} as const;
