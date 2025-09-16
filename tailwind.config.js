/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/renderer/**/*.{js,jsx,ts,tsx}",
    "./src/renderer/index.html"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f7ff',
          500: '#667eea',
          600: '#5a67d8',
          700: '#4c51bf'
        }
      }
    },
  },
  plugins: [],
}