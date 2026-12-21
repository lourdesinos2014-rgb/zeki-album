/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        carbon: { DEFAULT: '#14110f', 2: '#1d1816', 3: '#2a221f' },
        crema: { DEFAULT: '#efe4cf', dim: '#cbbfa6' },
        bordo: { DEFAULT: '#5c1a22', 2: '#3d1117' },
        rojo: '#a3342b',
        ambar: { DEFAULT: '#d98e2b', 2: '#a8681a' },
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', 'Impact', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"DM Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
