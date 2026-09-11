import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Banner } from './Banner';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Banner> = {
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
};

export default meta;

type Story = StoryObj<typeof Banner>;

export const Info: Story = {};

export const Warning: Story = {
  args: {
    tone: 'warning',
    title: 'Доска в архиве',
    description: 'Удалится 26 августа. Задачи можно только смотреть.',
    action: (
      <Button variant="secondary" size="small">
        Восстановить
      </Button>
    ),
  },
};

/** `danger` читается скринридером сразу: это уже случившийся отказ. */
export const Danger: Story = {
  args: {
    tone: 'danger',
    title: 'Вы остались единственным администратором',
    description: 'Второй администратор снял с себя роль раньше вас.',
  },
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
    icon: <span style={{ fontFamily: 'var(--fm)', fontSize: 11, color: 'var(--warn)' }}>◷</span>,
  },
};
