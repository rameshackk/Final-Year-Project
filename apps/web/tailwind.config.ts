import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#16211C',
          muted: '#2A3B33',
        },
        paper: {
          DEFAULT: '#FBFAF7',
          pure: '#FFFFFF',
          subtle: '#F4F1EA',
        },
        slate: {
          DEFAULT: '#5C6B65',
          light: '#889891',
          border: 'rgba(92, 107, 101, 0.2)',
        },
        exchange: {
          DEFAULT: '#1E6F5C',
          hover: '#175647',
          light: '#E6F2EE',
        },
        credit: {
          DEFAULT: '#C9862B',
          hover: '#A96E20',
          light: '#FBF3E8',
        },
        alert: {
          DEFAULT: '#A6382E',
          hover: '#872C24',
          light: '#FCEBEA',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Inter Tight"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        input: '6px',
        btn: '6px',
        card: '10px',
        table: '0px',
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'xs': '0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        overlay: '0 10px 30px -10px rgba(22, 33, 28, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
