/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        salon: {
          green: '#3B6D11',
          'green-light': '#EAF3DE',
          'green-mid': '#C0DD97',
          amber: '#854F0B',
          'amber-light': '#FAEEDA',
        }
      }
    }
  },
  plugins: []
}
