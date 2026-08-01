import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSass } from '@rsbuild/plugin-sass';
import { defineConfig } from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      // Вход на фреймворк: `@ambt-app/ui-kit/react`. Vue-адаптер добавляется
      // сюда же отдельным входом `vue/index` и своим плагином — ядро не меняется.
      'react/index': './src/react/index.ts',
      // Единственный вход со стилями: токены + CSS компонентов → dist/styles.css.
      // Держится отдельно, чтобы CSS не дублировался по фреймворковым входам.
      styles: './src/styles/index.ts',
    },
    // Отдельный tsconfig со «srcDir = src»: иначе tsc берёт общий корень вместе с
    // test/ и конфигами, и декларации уезжают в dist/src.
    tsconfigPath: './tsconfig.build.json',
  },
  lib: [
    {
      format: 'esm',
      // Bundleless-декларации: структура dist повторяет src, точка входа — dist/react/index.d.ts.
      dts: true,
      // autoExternal в ESM по умолчанию выносит peerDependencies наружу,
      // так что react / react-dom / react-router в бандл не попадают.
    },
  ],
  output: {
    target: 'web',
  },
  plugins: [pluginReact(), pluginSass()],
});
