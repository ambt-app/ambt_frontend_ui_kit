import { mergeRsbuildConfig } from '@rsbuild/core';
import { pluginSass } from '@rsbuild/plugin-sass';
import { pluginVue } from '@rsbuild/plugin-vue';
import type { StorybookConfig } from 'storybook-vue3-rsbuild';

const config: StorybookConfig = {
  stories: ['../src/vue/**/*.stories.ts'],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: 'storybook-vue3-rsbuild',
    options: {},
  },
  core: {
    // Storybook валидирует заголовок Host; за обратным прокси доменное имя нужно разрешить явно.
    allowedHosts: ['ui-vue.ambt.dev'],
  },
  rsbuildFinal: (rsbuildConfig) =>
    mergeRsbuildConfig(rsbuildConfig, {
      // Пресет storybook-vue3-rsbuild сам pluginVue() не регистрирует — только
      // алиас vue.esm-bundler и vue-docgen-loader. Корневого rsbuild.config.ts
      // у Rslib-пакета нет, поэтому плагины ставим здесь.
      plugins: [pluginVue(), pluginSass()],
    }),
};

export default config;
