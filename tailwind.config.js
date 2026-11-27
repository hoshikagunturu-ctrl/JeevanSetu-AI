/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        indigoDeep: '#4038AD',
        royalPurple: '#7954C8',
        lavender: '#B29AE8',
        softCoral: '#EAB0AC',
        sunsetOrange: '#F08049',
        peach: '#FFD2AC',
        warmIvory: '#FAF8F3',
        charcoal: '#171717',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Manrope"', '"Noto Sans Telugu"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        telugu: ['"Noto Sans Telugu"', '"Manrope"', 'sans-serif'],
        hindi: ['"Noto Sans Devanagari"', '"Manrope"', 'sans-serif'],
      },
      backgroundImage: {
        'sunset-intelligence': 'linear-gradient(135deg, #4038AD 0%, #B29AE8 52%, #F08049 100%)',
        'warm-compassion': 'linear-gradient(135deg, #F08049 0%, #EAB0AC 52%, #FFD2AC 100%)',
        'digital-india': 'linear-gradient(135deg, #4038AD 0%, #7954C8 50%, #B29AE8 100%)',
        'soft-aurora': 'linear-gradient(160deg, #B29AE8 0%, #EAB0AC 48%, #FAF8F3 100%)',
      },
      boxShadow: {
        'editorial': '0 24px 64px -16px rgba(64, 56, 173, 0.14), 0 8px 24px -8px rgba(23, 23, 23, 0.06)',
        'glow-indigo': '0 20px 50px -12px rgba(64, 56, 173, 0.35)',
        'glow-sunset': '0 20px 50px -12px rgba(240, 128, 73, 0.32)',
      },
    },
  },
  plugins: [],
};
