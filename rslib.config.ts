import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSass } from '@rsbuild/plugin-sass';
import { defineConfig } from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      index: './src/index.ts',
    },
    // Отдельный tsconfig со «srcDir = src»: иначе tsc берёт общий корень вместе с
    // test/ и конфигами, и декларации уезжают в dist/src.
    tsconfigPath: './tsconfig.build.json',
  },
  lib: [
    {
      format: 'esm',
      // Bundleless-декларации: структура dist повторяет src, точка входа — dist/index.d.ts.
      dts: true,
      // autoExternal в ESM по умолчанию выносит peerDependencies наружу,
      // так что react / react-dom / react-router в бандл не попадают.
      output: {
        // Префикс ambt- изолирует классы пакета от классов приложения-потребителя.
        cssModules: {
          localIdentName: 'ambt-[local]-[hash:base64:5]',
        },
      },
    },
  ],
  output: {
    target: 'web',
  },
  plugins: [pluginReact(), pluginSass()],
});
