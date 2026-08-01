import type { Preview } from 'storybook-react-rsbuild';
// Тот же набор, что уезжает в dist/styles.css: компоненты стили сами не импортируют.
import '../src/styles';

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
