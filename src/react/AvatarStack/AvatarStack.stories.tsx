import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { AvatarStack } from './AvatarStack';
import type { AvatarStackPerson } from './model/types';

const WATCHERS: AvatarStackPerson[] = [
  { id: '1', name: 'К. Кузнецова', initials: 'КК' },
  { id: '2', name: 'Д. Соколова', initials: 'ДС' },
  { id: '3', name: 'М. Орлов', initials: 'МО' },
  { id: '4', name: 'Т. Алиев', initials: 'ТА' },
  { id: '5', name: 'Бывший участник', former: true },
];

const more = (count: number) => `и ещё ${count}`;

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof AvatarStack> = {
  title: 'UI/AvatarStack',
  component: AvatarStack,
  parameters: { layout: 'centered' },
  args: {
    people: WATCHERS,
    label: 'Наблюдатели',
    emptyText: 'Никто не следит',
    formatOverflow: more,
    onClick: () => {},
  },
  argTypes: {
    size: { control: 'inline-radio', options: [20, 24, 26, 28, 30] },
    ring: { control: 'inline-radio', options: ['panel', 'page', 'surface'] },
  },
};

export default meta;

type Story = StoryObj<typeof AvatarStack>;

/** NF-08.1: пять наблюдателей — три плашки и «+2»; стопка — кнопка списка. Tab — кольцо фокуса (NF-08.2). */
export const WithOverflow: Story = {};

/** Без «+N»: людей не больше трёх. */
export const WithoutOverflow: Story = { args: { people: WATCHERS.slice(0, 2) } };

/** NF-08.3: «Никто не следит». */
export const Nobody: Story = { args: { people: [] } };

/** Без щелчка — картинка с доступным именем, без кнопки. */
export const Static: Story = { args: { onClick: undefined } };

/** Бывший участник и фото (K-46) в стопке. */
export const FormerAndPhoto: Story = {
  args: {
    people: [
      { id: '5', name: 'Бывший участник', former: true },
      { id: '6', name: 'Е. Васильева', initials: 'ЕВ', src: '/broken-photo.png' },
      ...WATCHERS.slice(0, 1),
    ],
  },
};

/** Кольцо цвета подложки: шторка (`panel`), страница (`page`), карточка (`surface`). */
export const Rings: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ padding: 12, background: 'var(--sfM)' }}>
        <AvatarStack {...args} ring="panel" />
      </div>
      <div style={{ padding: 12, background: 'var(--bgS)' }}>
        <AvatarStack {...args} ring="page" />
      </div>
      <div style={{ padding: 12, background: 'var(--surface)' }}>
        <AvatarStack {...args} ring="surface" />
      </div>
    </div>
  ),
};

/** Тёмный режим: те же токены `--sfM` / `--s2` / `--bgS` / `--ink`. */
export const Dark: Story = {
  globals: { mode: 'dark' },
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <AvatarStack {...args} />
      <AvatarStack {...args} people={[]} />
    </div>
  ),
};

/** 375 (NF-08.6): ряд под ключом шторки; на ≤ 767 стопка-кнопка — цель 44 (окно уже 768). */
export const Narrow: Story = {
  render: (args) => (
    <div
      style={{
        width: 375,
        boxSizing: 'border-box',
        padding: 16,
        background: 'var(--sfM)',
        display: 'flex',
        gap: 10,
        alignItems: 'center',
      }}
    >
      <AvatarStack {...args} />
    </div>
  ),
};
