import { BoardIcon, HomeIcon, PencilIcon } from '@ambt-app/icons/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from './Button';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  // Вариант с `to` рендерит react-router Link, которому нужен контекст роутера.
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    children: 'Button',
    variant: 'primary',
    size: 'normal',
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost', 'error', 'link'],
    },
    tone: {
      control: 'inline-radio',
      options: ['accent', 'muted', 'danger'],
    },
    dashed: { control: 'boolean' },
    size: {
      control: 'inline-radio',
      options: ['small', 'compact', 'normal', 'large', 'touch', 'composer'],
    },
    iconPosition: {
      control: 'inline-radio',
      options: ['left', 'right'],
    },
    icon: { control: false },
    to: { control: 'text' },
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

/** Ряд из всех вариантов — быстрый визуальный диф по палитре. */
const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

export const Ghost: Story = {
  args: { variant: 'ghost' },
};

// Имя стори — Error, но идентификатор другой: `Error` затенял бы глобальный тип.
export const Destructive: Story = {
  name: 'Error',
  args: { variant: 'error' },
};

export const AllVariants: Story = {
  render: () => (
    <Row>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="error">Error</Button>
    </Row>
  ),
};

export const Sizes: Story = {
  render: () => (
    <Row>
      <Button size="small">Small</Button>
      <Button size="compact">Compact</Button>
      <Button size="normal">Normal</Button>
      <Button size="large">Large</Button>
      <Button size="small" icon={<HomeIcon />}>
        Small
      </Button>
      <Button size="compact" icon={<HomeIcon />}>
        Compact
      </Button>
      <Button size="normal" icon={<HomeIcon />}>
        Normal
      </Button>
      <Button size="large" icon={<HomeIcon />}>
        Large
      </Button>
      <Button size="small" icon={<HomeIcon />} iconOnly aria-label="Home" />
      <Button size="normal" icon={<HomeIcon />} iconOnly aria-label="Home" />
      <Button size="large" icon={<HomeIcon />} iconOnly aria-label="Home" />
    </Row>
  ),
};

/**
 * Строка набора чата (AMBT-635, CH-4.5.x, 4.6.x): скрепка 40×40, «Отправить» высотой 40, «Отмена»
 * правки; ниже 768 всё по 44. Сужай окно до 375: высота меняется без смены размера в потребителе.
 */
export const Composer: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
      <Button size="composer" variant="ghost" icon={<HomeIcon />} iconOnly aria-label="Attach" />
      <div
        style={{
          flex: 1,
          minHeight: 40,
          border: '1px solid var(--line)',
          borderRadius: 'var(--ri)',
          padding: '8px 12px',
          background: 'var(--s2)',
        }}
      >
        Message
      </div>
      <Button size="composer" variant="secondary">
        Cancel
      </Button>
      <Button size="composer">Send</Button>
      <Button size="composer" icon={<HomeIcon />} iconOnly aria-label="Send" />
    </div>
  ),
};

export const Loading: Story = {
  args: { loading: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

/**
 * Загрузка не меняет размеров: подпись остаётся на месте и только гаснет, а
 * спиннер встаёт над ней. Верхний ряд — покой, нижний — та же кнопка в
 * загрузке; ширины совпадают.
 */
export const LoadingKeepsWidth: Story = {
  args: {},
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Row>
        <Button {...args} variant="primary">
          Создать ссылку
        </Button>
        <Button {...args} variant="secondary" icon={<HomeIcon />}>
          С иконкой
        </Button>
      </Row>
      <Row>
        <Button {...args} loading variant="primary">
          Создать ссылку
        </Button>
        <Button {...args} loading variant="secondary" icon={<HomeIcon />}>
          С иконкой
        </Button>
      </Row>
      {/* Спиннер у трёх размеров разный — 14 / 16 / 20; центр не должен зависеть
          от того, какой именно. */}
      <Row>
        <Button {...args} loading size="small" variant="primary">
          Мелкая
        </Button>
        <Button {...args} loading size="normal" variant="primary">
          Обычная
        </Button>
        <Button {...args} loading size="large" variant="primary">
          Крупная
        </Button>
      </Row>
    </div>
  ),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

/** Визуально «выбранное» состояние из макета, не CSS `:active`. */
export const Active: Story = {
  args: { active: true },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

export const IconLeft: Story = {
  args: { icon: <HomeIcon />, iconPosition: 'left', children: 'With icon' },
};

export const IconRight: Story = {
  args: { icon: <HomeIcon />, iconPosition: 'right', children: 'With icon' },
};

export const IconOnly: Story = {
  args: {
    icon: <HomeIcon />,
    iconOnly: true,
    children: undefined,
    'aria-label': 'Home',
  },
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="ghost" />
      <Button {...args} variant="error" />
    </Row>
  ),
};

export const IconOnlyStates: Story = {
  args: {
    icon: <HomeIcon />,
    iconOnly: true,
    children: undefined,
    'aria-label': 'Home',
  },
  render: (args) => (
    <Row>
      <Button {...args} variant="ghost" />
      <Button {...args} variant="ghost" active />
      <Button {...args} variant="ghost" loading />
      <Button {...args} variant="ghost" disabled />
    </Row>
  ),
};

/**
 * K-49: значок отдельно от размера кнопки — «Открыть на доске» 15 и карандаш 13
 * (X-TW.2, X-TW.3) у ghost iconOnly `small` (28) и `large` (44, ≤ 767).
 */
export const IconSize: Story = {
  args: { children: undefined },
  render: () => (
    <Row>
      <Button
        variant="ghost"
        size="small"
        iconOnly
        iconSize={15}
        icon={<BoardIcon />}
        aria-label="Открыть на доске"
      />
      <Button
        variant="ghost"
        size="small"
        iconOnly
        iconSize={13}
        icon={<PencilIcon />}
        aria-label="Изменить эпик"
      />
      <Button
        variant="ghost"
        size="large"
        iconOnly
        iconSize={15}
        icon={<BoardIcon />}
        aria-label="Открыть на доске"
      />
      <Button
        variant="ghost"
        size="large"
        iconOnly
        iconSize={13}
        icon={<PencilIcon />}
        aria-label="Изменить эпик"
      />
    </Row>
  ),
};

/**
 * Текстовая кнопка строки — рецепт прототипа: моно-капс 11px без подложки,
 * рамки и полей («Восстановить», «Показать ещё 20 задач», «Отозвать»). Краску
 * задаёт `tone`; загрузка и выключение — штатные, как у всех кнопок кита.
 */
export const LinkVariant: Story = {
  name: 'Link',
  render: () => (
    <Row>
      <Button variant="link">Восстановить</Button>
      <Button variant="link" tone="muted">
        Показать ещё 20 задач
      </Button>
      <Button variant="link" tone="danger">
        Отозвать
      </Button>
      <Button variant="link" loading>
        Восстановить
      </Button>
      <Button variant="link" disabled>
        Восстановить
      </Button>
    </Row>
  ),
};

/**
 * Пунктирная рамка вторичной кнопки — добавление того, чего ещё нет: «+ Колонка»
 * в окне колонок доски. Справа — погашенная на пределе колонок.
 */
export const Dashed: Story = {
  render: () => (
    <Row>
      <Button variant="secondary" dashed>
        + Колонка
      </Button>
      <Button variant="secondary" dashed disabled>
        + Колонка
      </Button>
    </Row>
  ),
};

/**
 * Ссылка в пунктирной рамке — «Показать ещё» панели уведомлений (NF-11.13): во всю
 * ширину раскладки, высота 32 (на ≤ 767 — 44); подгрузка — спиннер кита.
 */
export const DashedLink: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 384 }}>
      <Button variant="link" tone="default" dashed>
        Показать ещё
      </Button>
      <Button variant="link" tone="default" dashed loading>
        Показать ещё
      </Button>
    </div>
  ),
};
