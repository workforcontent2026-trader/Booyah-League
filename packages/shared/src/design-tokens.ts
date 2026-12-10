/** BOOYAH LEAGUE visual tokens. Used by Tailwind (web) and later by the mobile app. */
export const tokens = {
  colors: {
    background: '#07070A',
    surface: '#0F0F14',
    surfaceGlass: 'rgba(255, 255, 255, 0.04)',
    border: 'rgba(255, 255, 255, 0.10)',
    text: '#F5F5F7',
    textMuted: '#9A9AA6',
    brand: {
      orange: '#FF6A13',
      orangeGlow: 'rgba(255, 106, 19, 0.45)',
      purple: '#8B3DFF',
      red: '#E5173F',
    },
    status: {
      freeEntry: '#34D399',
      registrationOpen: '#FF6A13',
      registrationClosed: '#6B7280',
      live: '#E5173F',
      completed: '#8B3DFF',
    },
  },
  fontFamily: {
    display: ['"Orbitron"', 'system-ui', 'sans-serif'],
    body: ['"Inter"', 'system-ui', 'sans-serif'],
  },
  radius: {
    card: '16px',
    button: '12px',
  },
} as const;
