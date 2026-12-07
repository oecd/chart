import eslintReact from '@eslint-react/eslint-plugin';
import eslintJs from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

const eslintConfig = defineConfig([
  {
    ignores: ['.github/modernize/**', 'coverage/**', 'dist/**'],
  },
  eslintJs.configs.recommended,
  {
    files: ['src/**'],
    extends: [eslintReact.configs['recommended']],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'no-console': [
        'error',
        {
          allow: ['error'],
        },
      ],
    },
  },
  {
    files: ['src/**/__tests__/**'],
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.node,
      },
    },
  },
  {
    files: ['scripts/**', '*.config.{js,mjs,cjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['tests/**'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
  eslintPluginPrettierRecommended,
]);

export default eslintConfig;
