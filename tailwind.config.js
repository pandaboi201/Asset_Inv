/** @type {import('tailwindcss').Config} */
const withOpacity = (v) => `rgb(var(${v}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: withOpacity('--c-bg'),
        surface: withOpacity('--c-surface'),
        surface2: withOpacity('--c-surface2'),
        surface3: withOpacity('--c-surface3'),
        border: withOpacity('--c-border'),
        borderStrong: withOpacity('--c-border-strong'),
        content: withOpacity('--c-text'),
        soft: withOpacity('--c-text-soft'),
        muted: withOpacity('--c-text-muted'),
        primary: {
          DEFAULT: withOpacity('--c-primary'),
          600: withOpacity('--c-primary-600'),
          700: withOpacity('--c-primary-700'),
        },
        accent: withOpacity('--c-accent'),
        success: withOpacity('--c-success'),
        warning: withOpacity('--c-warning'),
        danger: withOpacity('--c-danger'),
        info: withOpacity('--c-info'),
        purple: withOpacity('--c-purple'),
        pink: withOpacity('--c-pink'),
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xl: '14px',
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15,23,42,.06), 0 1px 3px rgba(15,23,42,.08)',
        card: '0 4px 6px -1px rgba(15,23,42,.07), 0 2px 4px -2px rgba(15,23,42,.06)',
        lift: '0 12px 24px -8px rgba(15,23,42,.18), 0 4px 8px -4px rgba(15,23,42,.10)',
        pop: '0 24px 48px -12px rgba(15,23,42,.28)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        pulseSoft: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.06)' } },
        bounceDot: { '0%,100%': { transform: 'translateY(0)', opacity: '.5' }, '50%': { transform: 'translateY(-7px)', opacity: '1' } },
      },
      animation: {
        fadeUp: 'fadeUp .5s cubic-bezier(.16,1,.3,1) both',
        shimmer: 'shimmer 1.4s infinite',
        pulseSoft: 'pulseSoft 2s ease-in-out infinite',
        bounceDot: 'bounceDot 1s ease-in-out infinite',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(.34,1.56,.64,1)',
        out: 'cubic-bezier(.16,1,.3,1)',
      },
    },
  },
  plugins: [],
};
