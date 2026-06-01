/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ===== Khaleeji-modernist x Gulf-luxury system =====
        // Flat near-black field (jewellery seamless), warm neutrals, ONE brass accent.
        ink: {
          950: '#0A0A0B', // app field — true near-black
          900: '#0E0E10', // raised field
          850: '#141416', // card
          800: '#1A1A1D', // card hover / input
          700: '#242428', // hairline-on-dark fills
          600: '#33333A', // muted strokes
          500: '#52525B', // disabled text
        },
        // Brushed brass — the single accent. NOT gold-gradient. Used sparingly.
        brass: {
          DEFAULT: '#B08D57',
          light: '#C9A86E',
          dim: '#8A6E43',
        },
        // Warm neutral text ramp (paper, not pure white)
        sand: {
          50: '#F4F1EA', // primary text (warm off-white)
          100: '#E8E3D8',
          200: '#CFC7B6',
          300: '#A89F8C', // secondary text
          400: '#7C7568', // tertiary
        },
        // Restrained jewel accents — used only for semantic states, never decoration
        signal: {
          like: '#D6455D', // muted oxblood-rose (not hot pink)
          live: '#C9514E',
        },
      },
      fontFamily: {
        // Editorial Latin grotesque + equal-weight Arabic
        sans: ['"Suisse Intl"', '"Neue Haas"', 'Inter', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', 'Tajawal', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'], // editorial serif for wordmark/large display
      },
      borderRadius: {
        // Sharp by default. Max ~6px. Pills reserved for chips only.
        none: '0px',
        sm: '2px',
        DEFAULT: '4px',
        md: '6px',
        lg: '8px',
        full: '9999px',
      },
      letterSpacing: {
        tightest: '-0.04em',
        label: '0.14em', // uppercase micro-labels
        wide: '0.08em',
      },
      fontSize: {
        // micro label scale
        micro: ['10px', { lineHeight: '12px', letterSpacing: '0.14em' }],
      },
      boxShadow: {
        // No glow. Depth comes from black + hairline borders. Keep one subtle lift.
        lift: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 28px -16px rgba(0,0,0,0.9)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.32s cubic-bezier(0.22,1,0.36,1)',
        shimmer: 'shimmer 1.6s linear infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: {
          from: { transform: 'translateY(12px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
    },
  },
  plugins: [],
}
