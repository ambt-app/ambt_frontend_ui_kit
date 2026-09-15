import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Input } from '../Input';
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

/**
 * Предупреждение — плашка предела колонок в окне колонок доски. Глиф «!»
 * передаёт потребитель, моно 11px цветом `--warn` задаёт тон.
 */
export const Warning: Story = {
  args: {
    tone: 'warning',
    title: undefined,
    description:
      'Достигнут предел в 20 колонок на доску. Удалите или объедините ненужные, чтобы добавить новую.',
    icon: '!',
  },
};

/**
 * Ошибка — плашка отказа в форме модалки. `danger` читается скринридером сразу:
 * это уже случившийся отказ. Глиф «!» передаёт потребитель.
 */
export const Danger: Story = {
  args: {
    tone: 'danger',
    title: undefined,
    description:
      'Не удалось сохранить — сервис недоступен. Введённое имя не потеряно, попробуйте ещё раз.',
    icon: '!',
  },
};

/**
 * Отказ сервиса в форме переименования: значение не потеряно, плашка под полем,
 * а «Повторить» — кнопка подвала на месте «Сохранить», а не действие плашки.
 */
export const DangerInForm: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 388 }}>
      <Input aria-label="Название доски" defaultValue="Платформа импорта" />
      <Banner
        tone="danger"
        icon="!"
        description="Не удалось сохранить — сервис недоступен. Введённое имя не потеряно, попробуйте ещё раз."
      />
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
        <Button variant="secondary">Отмена</Button>
        <Button>Повторить</Button>
      </div>
    </div>
  ),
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
