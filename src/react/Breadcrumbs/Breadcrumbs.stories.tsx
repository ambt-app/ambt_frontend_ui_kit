import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Breadcrumbs } from './Breadcrumbs';
import type { BreadcrumbItem } from './model/types';

/** Путь WK-05.1: пространство, два предка, текущая страница. */
const PATH: BreadcrumbItem[] = [
  { id: 's', label: 'Разработка', href: '#dev' },
  { id: 'p1', label: 'Архитектура', href: '#p12' },
  { id: 'p2', label: 'Сервисы', href: '#p31' },
  { id: 'p3', label: 'svc-tracker' },
];

/** WK-05.5: короткий путь с длинным названием на 375 — режется последний сегмент. */
const LONG: BreadcrumbItem[] = [
  { id: 's', label: 'Разработка', href: '#dev' },
  { id: 'p1', label: 'Архитектура', href: '#p12' },
  { id: 'p2', label: 'Согласование формата событий шины между сервисами и подписками' },
];

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Breadcrumbs> = {
  title: 'UI/Breadcrumbs',
  component: Breadcrumbs,
  parameters: { layout: 'padded' },
  args: {
    items: PATH,
    label: 'Путь к странице',
    moreLabel: 'Показать весь путь',
    menuLabel: 'Скрытая часть пути',
    collapse: 'never',
    onNavigate: () => undefined,
  },
  argTypes: {
    collapse: { control: 'inline-radio', options: ['auto', 'always', 'never'] },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 720, maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Breadcrumbs>;

/** K-20, WK-05.1: полный путь над заголовком страницы. */
export const Full: Story = {};

/** WK-05.2…05.3: свёрнутая середина, «…» открывает меню скрытых страниц. */
export const Collapsed: Story = { args: { collapse: 'always' } };

/** WK-05.5: на 375 — первая, «…», две последние; путь из трёх режет последний. */
export const Narrow: Story = {
  args: { collapse: 'always', items: LONG },
  decorators: [
    (Story) => (
      <div style={{ width: 343 }}>
        <Story />
      </div>
    ),
  ],
};
