export const colors = {
  // Primary - Forest Greens
  forest: {
    900: '#1B3A2D',
    800: '#234B3A',
    700: '#2D5E49',
    600: '#377158',
    500: '#438D6E',
    400: '#5CA888',
    300: '#82C0A2',
    200: '#B0D9C5',
    100: '#DFF0E8',
    50: '#F2F9F5',
  },

  // Warm Creams
  cream: {
    900: '#5C4F3A',
    800: '#7A6B50',
    700: '#9A8B6E',
    600: '#B5A78E',
    500: '#D1C5AD',
    400: '#E2D9C5',
    300: '#EDE6D7',
    200: '#F5F0E5',
    100: '#FAF7F0',
    50: '#FDFCF8',
  },

  // Muted Browns (Earth tones)
  earth: {
    900: '#3D2E1E',
    800: '#5A4530',
    700: '#785C42',
    600: '#967456',
    500: '#AD8E70',
    400: '#C4A88C',
    300: '#D6C0A8',
    200: '#E8D8C6',
    100: '#F3ECE2',
    50: '#FAF6F1',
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
  choice: colors.forest[600],
  edible: colors.forest[400],
  caution: colors.amber[500],
  toxic: colors.danger[500],
  deadly: colors.danger[800],
} as const;
