/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: '#070912',
        regolith: '#c9b98f',
        mare: '#6b5f45',
        moondust: '#ece4cf',
        earthshine: '#8fa3c7',
      },
      fontFamily: {
        display: ['"Jost Variable"', 'Futura', 'sans-serif'],
        brand: ['"Bricolage Grotesque Variable"', '"Jost Variable"', 'sans-serif'],
        body: ['"Newsreader Variable"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
