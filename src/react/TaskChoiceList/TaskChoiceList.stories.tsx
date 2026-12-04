import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { TaskChoiceListItem, TaskChoiceListProps } from './model/types';
import { TaskChoiceList } from './TaskChoiceList';

// Выдача кадра NF-20.1 (`NewTaskModal`, набор «Кнопка входа не работает на телефоне»).
const ITEMS: TaskChoiceListItem[] = [
  ['DEV-48', 'Не работает кнопка входа', 'К выполнению', false],
  ['OPS-17', 'Кнопка входа не реагирует в Safari на телефоне', 'В работе', false],
  ['PRD-3', 'Вход с телефона: кнопка под клавиатурой', 'Выпущено', true],
  ['DEV-16', 'Индикатор перехода на кнопках входа', 'Ревью', false],
  ['OPS-15', 'Разметка кнопок входа на мобильной версии', 'К выполнению', false],
].map(([taskKey, title, column, done]) => ({
  taskKey: taskKey as string,
  title: title as string,
  column: column as string,
  done: done as boolean,
  href: `https://ambt.app/tracker/t/${taskKey}`,
}));

// Тексты — словарь трекера (`tracker.createTask.similar.*`), здесь — образцы.
const RU: Pick<TaskChoiceListProps, 'label' | 'hint' | 'emptyText' | 'doneLabel' | 'openLabel'> = {
  label: 'Похожие задачи',
  hint: 'выберите, чтобы связать новую как дубль',
  emptyText: 'Похожих нет',
  doneLabel: 'Готово',
  openLabel: (key) => `Открыть ${key} в новой вкладке`,
};

/** Ширина поля окна создания: `Modal size="medium"` — 480; лист — 375 без полей 16. */
const Frame = ({ width, children }: { width: number; children: ReactNode }) => (
  <div style={{ width, padding: 16, background: 'var(--surface)' }}>{children}</div>
);

const Interactive = (
  props: Omit<TaskChoiceListProps, 'value' | 'onValueChange'> & {
    initial?: string | null;
  },
) => {
  const { initial = null, ...rest } = props;
  // Повторное нажатие на выбранную строку отдаёт null — выбор снимается.
  const [value, setValue] = useState<string | null>(initial);
  return <TaskChoiceList {...rest} value={value} onValueChange={setValue} />;
};

const meta: Meta<typeof TaskChoiceList> = {
  title: 'UI/TaskChoiceList',
  component: TaskChoiceList,
  parameters: { layout: 'centered' },
  args: { ...RU, items: ITEMS, presentation: 'panel' },
};

export default meta;

type Story = StoryObj<typeof TaskChoiceList>;

/** NF-20.1 · окно: 5 строк, PRD-3 в «Выпущено» помечена «Готово». */
export const Panel: Story = {
  render: (args) => (
    <Frame width={480}>
      <Interactive {...args} />
    </Frame>
  ),
};

/** NF-20.4 · выбрана DEV-48: подложка и кольцо строки, название 500. Повторное нажатие снимает выбор. */
export const Selected: Story = {
  render: (args) => (
    <Frame width={480}>
      <Interactive {...args} initial="DEV-48" />
    </Frame>
  ),
};

/** NF-20.3 · «Похожих нет»: блок держит высоту, описание под ним не прыгает. */
export const Empty: Story = {
  args: { items: [] },
  render: (args) => (
    <Frame width={480}>
      <TaskChoiceList {...args} />
      <div style={{ marginTop: 16, color: 'var(--sub)', fontSize: 12 }}>Описание…</div>
    </Frame>
  ),
};

/** NF-20.6 · лист 375: 3 строки по 44, кольцо 20, без колонки. */
export const Sheet: Story = {
  args: { presentation: 'sheet' },
  render: (args) => (
    <Frame width={343}>
      <Interactive {...args} initial="OPS-17" />
    </Frame>
  ),
};

/** Длинные названия и колонки — многоточием в одну строку; ключи разной длины. */
export const LongTitles: Story = {
  args: {
    items: [
      {
        taskKey: 'SUPPORT-1204',
        title:
          'Кнопка входа не работает на телефоне после обновления браузера до последней версии и сброса кэша',
        column: 'Ожидает ответа клиента',
        href: 'https://ambt.app/tracker/t/SUPPORT-1204',
      },
      ...ITEMS.slice(0, 3),
    ],
  },
  render: (args) => (
    <Frame width={480}>
      <Interactive {...args} initial="PRD-3" />
    </Frame>
  ),
};

/** По ширине окна: сузьте вьюпорт до 767 — список станет листовым. */
export const Auto: Story = {
  args: { presentation: 'auto' },
  render: (args) => (
    <Frame width={480}>
      <Interactive {...args} />
    </Frame>
  ),
};
