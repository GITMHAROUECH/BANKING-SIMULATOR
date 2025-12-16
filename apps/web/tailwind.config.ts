import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Trading floor theme
        terminal: {
          bg: '#0a0a12',
          surface: '#12121e',
          card: '#1a1a2e',
          border: '#2a2a3e',
          hover: '#252538',
        },
        risk: {
          green: '#00ff88',
          'green-dim': '#00cc6a',
          red: '#ff4444',
          'red-dim': '#cc3636',
          yellow: '#ffcc00',
          'yellow-dim': '#ccaa00',
          blue: '#4488ff',
          'blue-dim': '#3366cc',
        },
        text: {
          primary: '#ffffff',
          secondary: '#a0a0b0',
          muted: '#606070',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Monaco', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 255, 136, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 255, 136, 0.4)' },
        },
      },
      boxShadow: {
        'terminal': '0 4px 20px rgba(0, 0, 0, 0.5)',
        'card': '0 2px 10px rgba(0, 0, 0, 0.3)',
        'glow-green': '0 0 20px rgba(0, 255, 136, 0.3)',
        'glow-red': '0 0 20px rgba(255, 68, 68, 0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
