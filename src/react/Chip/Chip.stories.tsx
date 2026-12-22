import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Avatar } from '../Avatar';
import { Chip } from './Chip';

const meta: Meta<typeof Chip> = {
  title: 'UI/Chip',
  component: Chip,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Option',
    dismissible: true,
  },
};

export default meta;

type Story = StoryObj<typeof Chip>;

export const Default: Story = {};

export const WithoutDismiss: Story = {
  args: {
    dismissible: false,
    onDismiss: undefined,
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    onDismiss: () => undefined,
  },
};

/** Ушедший человек (кадр CH-3.8.3): пунктир и серый, ✕ жив. */
export const Gone: Story = {
  args: {
    gone: true,
    children: 'Бывший участник · не перейдёт',
    onDismiss: () => undefined,
  },
};

/** Гасится только ✕, чип остаётся как есть. */
export const DismissDisabled: Story = {
  args: {
    dismissDisabled: true,
    onDismiss: () => undefined,
  },
};

/** Чип людей кадра DmModal «Кому»: высота 28, подпись 13, аватар 24 и ✕ 24 (AMBT-657). */
export const People: Story = {
  args: {
    size: 'md',
    children: 'Д. Соколова',
    avatar: <Avatar size={24}>ДС</Avatar>,
    onDismiss: () => undefined,
  },
};

/** Ушедший человек в размере md: пунктир и серый, заглушка бывшего участника. */
export const PeopleGone: Story = {
  args: {
    size: 'md',
    gone: true,
    children: 'Бывший участник · не перейдёт',
    avatar: <Avatar size={24} tone="former" />,
    onDismiss: () => undefined,
  },
};

/** «Уже в беседе» кадра DmModal: md без ✕ — справа поле 10, подложка --s2. */
export const PeopleFixed: Story = {
  args: {
    size: 'md',
    children: 'Вы',
    avatar: <Avatar size={24}>КК</Avatar>,
    dismissible: false,
    onDismiss: undefined,
  },
};
