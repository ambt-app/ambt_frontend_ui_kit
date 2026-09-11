import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Drawer from '../Drawer/Drawer.vue';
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
    variant: 'body',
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
    variant: 'body',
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

/**
 * В шторке кита. Тело шторки — контейнер прокрутки, и выступ подложки (8px вбок,
 * 4–6px вверх) вместе с кольцом фокуса живёт в его поле. Наведите курсор или
 * пройдите Tab: у подложки, поля правки и кольца видны все четыре края, а вбок
 * тело не прокручивается. Нижние отступы 12 и 18 — раскладка потребителя
 * (прототип :1099, :1106).
 */
export const InDrawer: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => ({
    components: { Drawer, InlineEdit },
    setup: () => ({
      title: ref('Починить импорт CSV с BOM'),
      editingTitle: ref(false),
      description: ref(
        'Импорт падает на файлах с BOM: первая колонка приходит с мусором.\nПроверить кодировку до парсинга.',
      ),
      editingDescription: ref(false),
      emptyBody: EMPTY_BODY,
    }),
    template: `
      <Drawer open title="Задача" close-label="Закрыть">
        <InlineEdit
          v-model="title"
          v-model:editing="editingTitle"
          required
          placeholder="Название задачи"
          field-label="Название задачи"
          edit-label="Нажмите, чтобы изменить название"
          style="margin-bottom: 12px"
        />
        <InlineEdit
          v-model="description"
          v-model:editing="editingDescription"
          variant="body"
          multiline
          placeholder="Контекст, ссылки, критерии готовности"
          field-label="Описание"
          :empty-text="emptyBody"
          hint="⌘↵ сохранить · Esc отменить"
          edit-label="Нажмите, чтобы изменить описание"
          style="margin-bottom: 18px"
        />
      </Drawer>
    `,
  }),
};
