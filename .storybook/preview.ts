import type { Preview } from 'storybook-react-rsbuild';
// Тот же набор, что уезжает в dist/styles.css: компоненты стили сами не импортируют.
import '../src/styles';
import './canvas.css';
import {
  appearanceGlobalTypes,
  appearanceInitialGlobals,
  applyAppearanceGlobals,
} from './appearance';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // Без addon backgrounds: фон превью красят сами токены (body на var(--bg)),
    // хардкоды старой тёмной темы уехали вместе с ней.
  },
  globalTypes: appearanceGlobalTypes,
  initialGlobals: appearanceInitialGlobals,
  decorators: [
    (Story, context) => {
      applyAppearanceGlobals(context.globals);

      return Story();
    },
  ],
};

export default preview;
