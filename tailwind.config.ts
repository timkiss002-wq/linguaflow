import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem', screens: { '2xl': '1280px' } },
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        han: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
        // headings: the English site sets its own face; the other two keep the body face
        display: ['var(--font-display)', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        // big characters on the Chinese and Korean sites: print-like serif faces
        hanzi: ['"Noto Serif SC"', '"Songti SC"', 'serif'],
        hangul: ['"Gowun Batang"', '"Noto Serif KR"', 'serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        success: { DEFAULT: 'hsl(var(--success))', foreground: 'hsl(var(--success-foreground))' },
        warning: { DEFAULT: 'hsl(var(--warning))', foreground: 'hsl(var(--warning-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        warm: { DEFAULT: 'hsl(var(--warm))', soft: 'hsl(var(--warm-soft))', foreground: 'hsl(var(--warm-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        sidebar: { DEFAULT: 'hsl(var(--sidebar))', foreground: 'hsl(var(--sidebar-foreground))' },
      },
      // every site sets its own --radius: the exercise book is square-cornered, the seal almost, the Korean site softer
      borderRadius: { '2xl': 'calc(var(--radius) + 8px)', xl: 'calc(var(--radius) + 4px)', lg: 'var(--radius)', md: 'max(2px, calc(var(--radius) - 4px))', sm: 'max(1px, calc(var(--radius) - 6px))' },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
