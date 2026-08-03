import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSass } from '@rsbuild/plugin-sass';
import { pluginVue } from '@rsbuild/plugin-vue';
import { defineConfig } from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      // Вход на фреймворк: `@ambt-app/ui-kit/react`. Vue — отдельный вход
      // `vue/index` со своим плагином; ядро не меняется.
      'react/index': './src/react/index.ts',
      'vue/index': './src/vue/index.ts',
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
      // Декларации эмитит vue-tsc (см. tsconfig.dts.json и скрипт build):
      // rslib lib.dts не умеет .vue SFC.
      dts: false,
      // autoExternal в ESM по умолчанию выносит peerDependencies наружу,
      // так что react / vue / vue-router в бандл не попадают.
    },
  ],
  output: {
    target: 'web',
  },
  plugins: [pluginReact(), pluginVue(), pluginSass()],
});
