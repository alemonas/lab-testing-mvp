import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import boundaries from 'eslint-plugin-boundaries';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  reactRefresh.configs.vite,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Modular-monolith boundaries. src/app/** and src/main.tsx are the
    // composition root — deliberately left unclassified so they can import
    // any module. Everything else must respect the dependency policy below.
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.app.json' },
      },
      'boundaries/elements': [
        {
          type: 'authentication',
          category: 'platform',
          pattern: 'src/modules/authentication/**/*',
          mode: 'full',
        },
        { type: 'shared', category: 'platform', pattern: 'src/shared/**/*', mode: 'full' },
        {
          type: 'modules',
          pattern: 'src/modules/*/**/*',
          capture: ['moduleName'],
          mode: 'full',
        },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          rules: [
            { allow: { dependency: { kind: 'type' } } },
            { from: { category: 'platform' }, allow: { to: { category: ['platform'] } } },
            {
              from: { type: 'modules' },
              allow: [
                { to: { category: 'platform' } },
                {
                  to: { type: ['modules'], captured: { moduleName: '{{ from.captured.moduleName }}' } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
);
