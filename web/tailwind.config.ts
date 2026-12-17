import type { Config } from 'tailwindcss';

// Konfigurasi Tailwind CSS yang mengambil seluruh warna dari design tokens Bagian 7
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-hover': 'var(--color-primary-hover)',
        'primary-soft': 'var(--color-primary-soft)',
        'on-primary': 'var(--color-on-primary)',
        secondary: 'var(--color-secondary)',
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        text: 'var(--color-text)',
        'text-muted': 'var(--color-text-muted)',
        neutral: 'var(--color-neutral)',
        info: 'var(--color-info)',
        'status-safe': 'var(--color-status-safe)',
        'status-attention': 'var(--color-status-attention)',
        'on-status-attention': 'var(--color-on-status-attention)',
        'status-risk': 'var(--color-status-risk)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
