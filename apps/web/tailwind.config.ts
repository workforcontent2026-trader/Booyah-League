import type { Config } from 'tailwindcss';
import { tokens } from '@booyah/shared/design-tokens';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: tokens.colors.background,
        surface: tokens.colors.surface,
        border: tokens.colors.border,
        text: tokens.colors.text,
        muted: tokens.colors.textMuted,
        brand: tokens.colors.brand,
        status: tokens.colors.status,
      },
      fontFamily: {
        display: [...tokens.fontFamily.display],
        body: [...tokens.fontFamily.body],
      },
      borderRadius: {
        card: tokens.radius.card,
        button: tokens.radius.button,
      },
      boxShadow: {
        glow: `0 0 24px ${tokens.colors.brand.orangeGlow}`,
      },
    },
  },
  plugins: [],
};

export default config;
