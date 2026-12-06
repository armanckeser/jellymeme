import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const config = [
  // site/ is its own Astro project with its own build (site/package.json).
  { ignores: ['.next/**', 'node_modules/**', 'data/**', 'renders/**', 'site/**'] },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Route handlers and library code legitimately catch without binding.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
    },
  },
]

export default config
