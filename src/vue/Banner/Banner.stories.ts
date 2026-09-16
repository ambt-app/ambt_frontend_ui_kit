import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from '../Button/Button.vue';
import Input from '../Input/Input.vue';
import Banner from './Banner.vue';
import type { BannerProps } from './model/types';

const meta = {
  title: 'UI/Banner',
  component: Banner,
  parameters: { layout: 'padded' },
  args: {
    tone: 'info',
    title: 'Архив хранится неделю',
    description: 'Потом задачи и доски удаляются без возможности вернуть.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['info', 'warning', 'danger', 'neutral'] },
  },
  render: (args) => ({
    components: { Banner },
    setup: () => ({ args }),
    template: '<Banner v-bind="args" />',
  }),
} satisfies Meta<BannerProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Info: Story = {};

/** Глиф «!» в слоте `#icon` — краску, гарнитуру и кегль ему задаёт тон. */
const withGlyph = {
  render: (args: BannerProps) => ({
    components: { Banner },
    setup: () => ({ args }),
    template: `
      <Banner v-bind="args">
        <template #icon>!</template>
      </Banner>
    `,
  }),
};

/** Предупреждение — плашка предела колонок в окне колонок доски. */
export const Warning: Story = {
  ...withGlyph,
  args: {
    tone: 'warning',
    title: undefined,
    description:
      'Достигнут предел в 20 колонок на доску. Удалите или объедините ненужные, чтобы добавить новую.',
  },
};

/**
 * Ошибка — плашка отказа в форме модалки. `danger` читается скринридером сразу:
 * это уже случившийся отказ.
 */
export const Danger: Story = {
  ...withGlyph,
  args: {
    tone: 'danger',
    title: undefined,
    description:
      'Не удалось сохранить — сервис недоступен. Введённое имя не потеряно, попробуйте ещё раз.',
  },
};

/**
 * Отказ сервиса в форме переименования: значение не потеряно, плашка под полем,
 * а «Повторить» — кнопка подвала на месте «Сохранить», а не действие плашки.
 */
export const DangerInForm: Story = {
  render: () => ({
    components: { Banner, Button, Input },
    template: `
      <div style="display: flex; flex-direction: column; gap: 10px; width: 388px">
        <Input aria-label="Название доски" model-value="Платформа импорта" />
        <Banner
          tone="danger"
          description="Не удалось сохранить — сервис недоступен. Введённое имя не потеряно, попробуйте ещё раз."
        >
          <template #icon>!</template>
        </Banner>
        <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 6px">
          <Button variant="secondary">Отмена</Button>
          <Button>Повторить</Button>
        </div>
      </div>
    `,
  }),
};

/**
 * Справочная плашка без статуса — срок хранения архива. Глиф выбирает
 * потребитель: в прототипе это моно «◷» цветом `--warn`.
 */
export const Neutral: Story = {
  args: {
    tone: 'neutral',
    title: undefined,
    description:
      'Архив хранится 90 дней с момента архивации, затем доски и задачи удаляются безвозвратно. Восстановить можно в любой момент до удаления — задачи вернутся в свои колонки.',
  },
  render: (args) => ({
    components: { Banner },
    setup: () => ({ args }),
    template: `
      <Banner v-bind="args">
        <template #icon>
          <span style="font-family: var(--fm); font-size: 11px; color: var(--warn)">◷</span>
        </template>
      </Banner>
    `,
  }),
};
