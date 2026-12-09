import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

/**
 * Flat config (ESLint 9) — required by eslint-config-next@16, which dropped
 * the legacy `.eslintrc` format. Mirrors the previous `next/core-web-vitals`
 * + `next/typescript` extends.
 */
const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'node_modules/**',
      'next-env.d.ts',
      'data/**',
    ],
  },
];

export default eslintConfig;
