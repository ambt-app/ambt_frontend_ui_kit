import { mergeRsbuildConfig } from '@rsbuild/core';
import { pluginSass } from '@rsbuild/plugin-sass';
import type { StorybookConfig } from 'storybook-react-rsbuild';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: 'storybook-react-rsbuild',
    options: {},
  },
  core: {
    // Storybook валидирует заголовок Host; за обратным прокси доменное имя нужно разрешить явно.
    allowedHosts: ['ui.ambt.dev'],
  },
  rsbuildFinal: (rsbuildConfig) =>
    mergeRsbuildConfig(rsbuildConfig, {
      plugins: [pluginSass()],
      output: {
        // Те же имена классов, что и в собранном пакете, — стори не расходятся с dist.
        cssModules: {
          localIdentName: 'ambt-[local]-[hash:base64:5]',
        },
      },
    }),
};

export default config;
