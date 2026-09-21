import type { Preview } from 'storybook-vue3-rsbuild';
import { setup } from 'storybook-vue3-rsbuild';
import { createMemoryHistory, createRouter } from 'vue-router';
// Тот же набор, что уезжает в dist/styles.css: компоненты стили сами не импортируют.
import '../src/styles';
// Шрифты — отдельным входом, как у хоста: в styles.css их нет (src/fonts/README.md).
import '../src/fonts/fonts.css';
import '../.storybook/canvas.css';
import {
  appearanceGlobalTypes,
  appearanceInitialGlobals,
  applyAppearanceGlobals,
} from '../.storybook/appearance';

// Вариант с `to` рендерит vue-router RouterLink — регистрируем роутер глобально.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
});

setup((app) => {
  app.use(router);
});

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  globalTypes: appearanceGlobalTypes,
  initialGlobals: appearanceInitialGlobals,
  decorators: [
    (story, context) => {
      applyAppearanceGlobals(context.globals);

      return story();
    },
  ],
};

export default preview;
