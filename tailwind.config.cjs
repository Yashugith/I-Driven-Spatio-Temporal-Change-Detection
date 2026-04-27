module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        'trend-pink': '#ff4d8b',
        'trend-purple': '#7c3aed',
        'trend-indigo': '#4f46e5'
      },
      backgroundImage: {
        'trend-gradient': 'linear-gradient(135deg,#ff4d8b 0%, #7c3aed 50%, #4f46e5 100%)'
      }
    },
  },
  plugins: [],
}
