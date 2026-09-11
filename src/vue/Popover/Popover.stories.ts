import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Button from '../Button';
import { Drawer } from '../Drawer';
import Popover from './Popover.vue';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Popover> = {
  title: 'UI/Popover',
  component: Popover,
  parameters: {
    // Поповер сам себе раскладка: слой `fixed` во весь экран, панель — от якоря.
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Popover>;

const BOARDS = ['Разработка', 'Дизайн', 'Маркетинг', 'Поддержка'];

/** Строки выбора — заглушка содержимого: сам список в поповер кладёт потребитель. */
const ROWS = `
  <div style="display: flex; flex-direction: column; gap: 1px">
    <div v-for="board in boards" :key="board" style="padding: 8px 10px; font-size: 13px">
      {{ board }}
    </div>
  </div>
`;

/**
 * Якорь — кнопка, поповер встаёт у неё по щелчку. Узел берётся из события,
 * как в прототипе (:2626), закрывает потребитель по просьбе поповера.
 */
const useAnchor = () => {
  const anchor = ref<HTMLElement | null>(null);
  const openAt = (event: MouseEvent) => {
    anchor.value = event.currentTarget as HTMLElement;
  };
  const close = () => {
    anchor.value = null;
  };
  return { anchor, openAt, close, boards: BOARDS };
};

/** Поповер выбора: панель 280 под якорем, щелчок мимо и Esc закрывают. */
export const Choice: Story = {
  render: () => ({
    components: { Button, Popover },
    setup: useAnchor,
    template: `
      <div style="padding: 24px">
        <Button variant="secondary" @click="openAt">Доска</Button>
        <Popover :open="anchor !== null" :anchor="anchor" :width="280" label="Доска" @close="close">
          ${ROWS}
        </Popover>
      </div>
    `,
  }),
};

/**
 * Фокус при открытии — в строку поиска (`initial-focus`), как у списка в
 * карточке задачи (прототип :2066). Без него фокус уходит на саму панель.
 */
export const WithSearch: Story = {
  render: () => ({
    components: { Button, Popover },
    setup: () => ({ ...useAnchor(), search: ref<HTMLInputElement | null>(null) }),
    template: `
      <div style="padding: 24px">
        <Button variant="secondary" @click="openAt">Исполнитель</Button>
        <Popover
          :open="anchor !== null"
          :anchor="anchor"
          :width="280"
          label="Исполнитель"
          :initial-focus="search"
          @close="close"
        >
          <input ref="search" placeholder="Найти участника" style="width: 100%" />
          ${ROWS}
        </Popover>
      </div>
    `,
  }),
};

/** Якорь у нижнего края: снизу не помещается — панель раскрывается вверх. */
export const FlipsUp: Story = {
  render: () => ({
    components: { Button, Popover },
    setup: useAnchor,
    template: `
      <div style="min-height: 100vh; box-sizing: border-box; padding: 24px; display: flex; align-items: flex-end">
        <Button variant="secondary" @click="openAt">Срок</Button>
        <Popover :open="anchor !== null" :anchor="anchor" :width="300" label="Срок" @close="close">
          <div style="height: 300px; display: grid; place-items: center; font-size: 13px">Календарь</div>
        </Popover>
      </div>
    `,
  }),
};

/**
 * Внутри шторки, как в карточке задачи: первый Esc закрывает поповер, второй —
 * шторку; щелчок по затемнению при открытом поповере только закрывает поповер.
 */
export const InDrawer: Story = {
  render: () => ({
    components: { Button, Drawer, Popover },
    setup: () => ({ ...useAnchor(), drawerOpen: ref(true) }),
    template: `
      <div style="padding: 24px">
        <Button @click="drawerOpen = true">Открыть шторку</Button>
        <Drawer
          :open="drawerOpen"
          title="Починить импорт CSV с BOM"
          close-label="Закрыть"
          @close="drawerOpen = false"
        >
          <Button variant="secondary" @click="openAt">Доска</Button>
          <Popover :open="anchor !== null" :anchor="anchor" :width="280" label="Доска" @close="close">
            ${ROWS}
          </Popover>
        </Drawer>
      </div>
    `,
  }),
};
