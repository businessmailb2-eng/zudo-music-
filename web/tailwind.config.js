/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#06050A',
          900: '#0A0812',
          850: '#0E0B18',
          800: '#13101F',
          700: '#1B1728',
          600: '#241F35',
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
        electric: '#D946EF',
        silver: {
          100: '#F4F5F8',
          200: '#DCDEE6',
          300: '#C2C5D1',
          400: '#9CA0B0',
          500: '#787C8D',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', 'Space Grotesk', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        hud: '0.22em',
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(139, 92, 246, 0.55)',
        'glow-lg': '0 20px 80px -20px rgba(139, 92, 246, 0.65)',
        dock: '0 24px 70px -30px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(255,255,255,0.06) inset',
        card: '0 18px 50px -25px rgba(0,0,0,0.9)',
      },
      backgroundImage: {
        'chrome-text': 'linear-gradient(112deg, #FFFFFF 0%, #E7E9F0 22%, #A8ACBC 45%, #F7F7FA 62%, #8E92A3 82%, #FFFFFF 100%)',
        'violet-fade': 'linear-gradient(135deg, rgba(139,92,246,0.35), rgba(217,70,239,0.12) 55%, transparent)',
      },
      keyframes: {
        aurora: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)', opacity: '0.7' },
          '33%': { transform: 'translate3d(6%, -4%, 0) scale(1.12)', opacity: '0.9' },
          '66%': { transform: 'translate3d(-5%, 5%, 0) scale(0.96)', opacity: '0.6' },
        },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        eq: {
          '0%, 100%': { transform: 'scaleY(0.25)' },
          '50%': { transform: 'scaleY(1)' },
        },
        marquee: {
          '0%, 12%': { transform: 'translateX(0)' },
          '88%, 100%': { transform: 'translateX(var(--marquee-shift, -40%))' },
        },
      },
      animation: {
        aurora: 'aurora 22s ease-in-out infinite',
        'spin-slow': 'spin-slow 26s linear infinite',
        float: 'float 7s ease-in-out infinite',
        shimmer: 'shimmer 2.2s ease-in-out infinite',
        eq: 'eq 0.9s ease-in-out infinite',
        marquee: 'marquee 12s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
