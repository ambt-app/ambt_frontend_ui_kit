import { MoreIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from '../Button';
import Card from './Card.vue';
import CardActions from './CardActions.vue';
import type { CardProps } from './model/types';

type CardArgs = CardProps & {
  default?: string;
  actions?: string;
};

const meta = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  args: {
    title: 'Title',
    titleAs: 'p',
  },
  argTypes: {
    titleAs: {
      control: 'select',
      options: ['p', 'div', 'h2', 'h3', 'h4'],
    },
  },
  decorators: [
    () => ({
      template: '<div style="width: 400px"><story /></div>',
    }),
  ],
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card v-bind="args">
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
} satisfies Meta<CardArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    title: 'Title',
    default: 'Card body content',
  },
};

export const TitleOnly: Story = {
  args: {
    title: 'Title',
  },
};

export const ContentOnly: Story = {
  args: {
    title: undefined,
    default: 'Card body without a title',
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card>
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
};

export const WithActions: Story = {
  args: {
    title: 'Личные данные',
    default: 'Card body content',
  },
  render: (args) => ({
    components: { Card, Button },
    setup: () => ({ args }),
    template: `
      <Card v-bind="args">
        <template #actions>
          <Button variant="ghost" size="small">Редактировать</Button>
        </template>
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
};

export const TitleAsDiv: Story = {
  args: {
    title: undefined,
    titleAs: 'div',
    default: 'Card body content',
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card :title-as="args.titleAs">
        <template #title>
          <span>Title</span>
          <span style="margin-left: 8px; color: var(--sub)">badge</span>
        </template>
        <template v-if="args.default" #default>{{ args.default }}</template>
      </Card>
    `,
  }),
};

/**
 * Отклик на наведение и на фокус ссылки внутри. Кликабельность даёт не проп, а
 * потребитель — здесь это ссылка внутри карточки.
 *
 * Сам отклик у каждой стилистики свой и приходит переменными --ch*: Верстак
 * обводит карточку пунктиром, не двигая её; Бетон прыгает по диагонали с
 * жёсткой тенью ступенями; Иней приподнимает и усиливает стекло; Линза
 * подрастает с перелётом. Переключается тулбаром стилистики, без правки стори.
 */
export const Interactive: Story = {
  args: {
    title: undefined,
    interactive: true,
    default: 'Разработка',
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card :interactive="args.interactive">
        <a href="#board" style="color: inherit; text-decoration: none; font: inherit">{{ args.default }}</a>
      </Card>
    `,
  }),
};

/**
 * Вторая плотность языка: поля 12/13 вместо 18/18/16. Просторная карточка
 * стоит под содержимое страницы, плотная — под элемент списка: карточку задачи
 * на канбане, плитку в ряду. Всё остальное — поверхность, рамка, радиус, тень,
 * стекло и отклик — у них общее, поэтому это ось, а не второй компонент.
 */
export const Compact: Story = {
  args: {
    title: undefined,
    compact: true,
    interactive: true,
  },
  render: (args) => ({
    components: { Card },
    setup: () => ({ args }),
    template: `
      <Card :compact="args.compact" :interactive="args.interactive">
        <div style="margin-bottom: 7px; color: var(--accT); font-family: var(--fm)">DEV-14</div>
        <div style="font-size: 13.5px; font-weight: 500">Починить импорт CSV с BOM</div>
      </Card>
    `,
  }),
};

/**
 * Действия по наведению — «⋯» карточки задачи и карточки доски в прототипе
 * (:482, :487, :159, :167). Мышью кнопка прозрачна, пока указатель не над
 * карточкой; Tab до неё проявляет её фокусом; на таче она видна всегда.
 * `actionsActive` — меню открыто: кнопка держится видимой, когда указатель
 * ушёл с карточки.
 *
 * «⋯» стоит не в шапке, а в строке ключа, — поэтому `CardActions`, а не слот
 * `#actions`: у плотной карточки шапки в прототипе нет. Слот шапки ось прячет
 * так же.
 *
 * Заголовок — ссылка, растянутая по карточке, как у карточек задачи и доски
 * трекера. «⋯» обязана попадать поверх неё и в покое, и пока проявляется:
 * быстрый клик по ней открывает меню, а не задачу.
 */
export const ActionsOnHover: Story = {
  argTypes: {
    actionsOnHover: { control: 'boolean' },
    actionsActive: { control: 'boolean' },
  },
  args: {
    title: undefined,
    compact: true,
    interactive: true,
    actionsOnHover: true,
    actionsActive: false,
  },
  render: (args) => ({
    components: { Card, CardActions, Button, MoreIcon },
    setup: () => ({ args }),
    template: `
      <Card
        :compact="args.compact"
        :interactive="args.interactive"
        :actions-on-hover="args.actionsOnHover"
        :actions-active="args.actionsActive"
        style="position: relative"
      >
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 7px">
          <span style="color: var(--accT); font-family: var(--fm)">DEV-14</span>
          <CardActions>
            <Button variant="ghost" size="small" icon-only aria-label="Действия с задачей" style="z-index: 1">
              <template #icon><MoreIcon /></template>
            </Button>
          </CardActions>
        </div>
        <a href="#task" style="display: block; color: inherit; text-decoration: none; font-size: 13.5px; font-weight: 500">
          Починить импорт CSV с BOM
          <span aria-hidden="true" style="position: absolute; inset: 0"></span>
        </a>
      </Card>
    `,
  }),
};
