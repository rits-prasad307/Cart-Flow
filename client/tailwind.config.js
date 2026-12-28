/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF7F2',
        cream: '#F3EDE2',
        parchment: '#EAE1D3',
        sand: '#E4DBD0',
        stone: '#6B625A',
        charcoal: '#1A1715',
        ink: '#12100E',
        champagne: '#A68652',
        'champagne-light': '#C7AD7F',
        'champagne-dark': '#856A3D',
        burgundy: '#5C1D24',
        'burgundy-dark': '#45141A',
        forest: '#2E5945',
        amberwarm: '#9A6B25',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 10px 30px -15px rgba(26, 23, 21, 0.12)',
        subtle: '0 2px 10px rgba(26, 23, 21, 0.05)',
      },
      letterSpacing: {
        editorial: '0.16em',
        wideui: '0.1em',
      },
    },
  },
  plugins: [],
};
