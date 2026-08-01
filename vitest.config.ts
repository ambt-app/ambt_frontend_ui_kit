import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    include: ['src/**/__tests__/**/*.{test,spec}.{ts,tsx}'],
    alias: {
      // `react-router` и `react-router/dom` резолвятся в разные сборки (CJS vs ESM),
      // из-за чего получаются два Router-контекста и useLocation() падает. DOM-энтри
      // добавляет только хелперы гидратации, которые пакету не нужны, так что
      // схлопываем его на основной энтри — остаётся один инстанс.
      'react-router/dom': 'react-router',
      '@/': new URL('./src/', import.meta.url).pathname,
    },
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        '**/*.d.ts',
        '**/__tests__/**',
        '**/*.stories.tsx',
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
      },
    },
  },
});
