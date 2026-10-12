import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    // Помощники прогона (`test/scssRules.ts`) тоже под тестом: разбор SCSS
    // охраняет литералы кита, и его собственная поломка тихо обесценила бы
    // каждый стилевой тест сразу.
    include: ['src/**/__tests__/**/*.{test,spec}.{ts,tsx}', 'test/__tests__/**/*.{test,spec}.ts'],
    alias: {
      // `react-router` и `react-router/dom` резолвятся в разные сборки (CJS vs ESM),
      // из-за чего получаются два Router-контекста и useLocation() падает. DOM-энтри
      // добавляет только хелперы гидратации, которые пакету не нужны, так что
      // схлопываем его на основной энтри — остаётся один инстанс.
      'react-router/dom': 'react-router',
      '@/': new URL('./src/', import.meta.url).pathname,
      // Редактор импортирует кит входом `./react` (в сборке — внешний импорт);
      // под тестом это исходники.
      '@ambt-app/ui-kit/react': new URL('./src/react/index.ts', import.meta.url).pathname,
    },
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov', 'json-summary'],
      include: ['src/**/*.{ts,tsx,vue}'],
      exclude: [
        '**/*.d.ts',
        '**/__tests__/**',
        '**/*.stories.tsx',
        '**/*.stories.ts',
        'src/styles/index.ts',
        'src/**/index.ts',
        'src/**/index.tsx',
      ],
      // Только glob-пороги: верхнеуровневые thresholds Vitest применил бы ко всем
      // файлам разом, включая барели и стори.
      thresholds: {
        // Ядро — чистые функции, с него спрос выше, чем с адаптеров.
        'src/core/**': {
          statements: 90,
          branches: 85,
          functions: 90,
          lines: 90,
        },
        'src/react/**': {
          statements: 80,
          branches: 70,
          functions: 80,
          lines: 80,
        },
        'src/vue/**': {
          statements: 80,
          branches: 70,
          functions: 80,
          lines: 80,
        },
      },
    },
  },
});
