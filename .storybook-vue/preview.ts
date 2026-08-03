import type { Preview } from 'storybook-vue3-rsbuild';
import { setup } from 'storybook-vue3-rsbuild';
import { createMemoryHistory, createRouter } from 'vue-router';
// Тот же набор, что уезжает в dist/styles.css: компоненты стили сами не импортируют.
import '../src/styles';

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
    backgrounds: {
      options: {
        dark: { name: 'dark', value: '#0e0e1a' },
        surface: { name: 'surface', value: '#141422' },
      },
    },
  },
  initialGlobals: {
    backgrounds: { value: 'dark' },
  },
};

export default preview;
