import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import InlineEdit from './InlineEdit.vue';
import type { InlineEditProps } from './model/types';

const EMPTY_BODY =
  'Описание не заполнено — добавьте контекст, чтобы команде было проще подхватить задачу.';

/**
 * Компонент управляемый целиком: черновик и режим держит потребитель через
 * `v-model` и `v-model:editing`. Ширина — колонка шторки задачи, поля по бокам —
 * место под выступ подложки на 8px.
 */
const meta = {
  title: 'UI/InlineEdit',
  component: InlineEdit,
  parameters: { layout: 'padded' },
  args: { modelValue: 'Починить импорт CSV с BOM', editing: false },
  render: (args) => ({
    components: { InlineEdit },
    setup: () => {
      const value = ref(args.modelValue);
      const editing = ref(args.editing);
      return { args, value, editing };
    },
    template: `
      <div style="max-width: 560px; padding: 8px 16px">
        <InlineEdit v-bind="args" v-model="value" v-model:editing="editing" />
      </div>
    `,
  }),
} satisfies Meta<InlineEditProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Заголовок карточки: Enter — готово, Esc — откат, пустым не сохраняется (прототип :1096, :1099). */
export const Title: Story = {
  args: {
    required: true,
    placeholder: 'Название задачи',
    editLabel: 'Нажмите, чтобы изменить название',
  },
};

/** Описание: Enter — перенос, Cmd/Ctrl+Enter — готово, подсказка под полем (прототип :1102–:1106). */
export const Body: Story = {
  args: {
    size: 'body',
    multiline: true,
    modelValue:
      'Импорт падает на файлах с BOM: первая колонка приходит с мусором.\nПроверить кодировку до парсинга.',
    placeholder: 'Контекст, ссылки, критерии готовности',
    emptyText: EMPTY_BODY,
    hint: '⌘↵ сохранить · Esc отменить',
    editLabel: 'Нажмите, чтобы изменить описание',
  },
};

/** Пустое описание: в покое — заглушка цветом --sub (прототип :2612, :2677). */
export const EmptyBody: Story = {
  args: {
    size: 'body',
    multiline: true,
    modelValue: '',
    placeholder: 'Контекст, ссылки, критерии готовности',
    emptyText: EMPTY_BODY,
    hint: '⌘↵ сохранить · Esc отменить',
    editLabel: 'Нажмите, чтобы изменить описание',
  },
};

/** Архив — только чтение: та же геометрия, без кнопки и наведения. */
export const ReadOnly: Story = { args: { readOnly: true } };
