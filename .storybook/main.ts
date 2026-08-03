import { mergeRsbuildConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSass } from '@rsbuild/plugin-sass';
import type { StorybookConfig } from 'storybook-react-rsbuild';

const config: StorybookConfig = {
  stories: ['../src/react/**/*.stories.tsx'],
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
      // Без pluginReact SWC компилирует JSX в classic React.createElement,
      // а в сторис React не импортирован (jsx: react-jsx) → ReferenceError.
      plugins: [pluginReact(), pluginSass()],
    }),
};

export default config;
