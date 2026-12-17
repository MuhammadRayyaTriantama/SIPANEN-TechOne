import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Konfigurasi ESLint untuk kode TypeScript dan React di web/
export default tseslint.config(
  {
    ignores: ['dist', 'node_modules', 'public/mockServiceWorker.js'],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Pastikan kode tetap rapi tanpa nilai any yang longgar
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);
