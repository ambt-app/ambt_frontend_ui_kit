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

/** WK-07.1 «Уровень 1…6»: глубокий путь шире колонки. */
const DEEP: BreadcrumbItem[] = [
  { id: 'l1', label: 'Разработка · Уровень 1', href: '#l1' },
  { id: 'l2', label: 'Уровень 2 · Платформа', href: '#l2' },
  { id: 'l3', label: 'Уровень 3 · Инфраструктура', href: '#l3' },
  { id: 'l4', label: 'Уровень 4 · Резервные копии', href: '#l4' },
  { id: 'l5', label: 'Уровень 5 · Регламенты', href: '#l5' },
  { id: 'l6', label: 'Уровень 6 · Проверка восстановления из резервной копии' },
];

/**
 * WK-05 (AMBT-105): `auto` сворачивает середину и на широком экране, когда путь не
 * помещается в строку, — потяните край рамки, и путь развернётся.
 */
export const Overflow: Story = {
  args: { collapse: 'auto', items: DEEP },
  decorators: [
    (Story) => (
      <div style={{ width: 720, maxWidth: '100%', resize: 'horizontal', overflow: 'hidden' }}>
        <Story />
      </div>
    ),
  ],
};
