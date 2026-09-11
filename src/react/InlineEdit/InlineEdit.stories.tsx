import { type ComponentProps, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { InlineEdit } from './InlineEdit';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof InlineEdit> = {
  title: 'UI/InlineEdit',
  component: InlineEdit,
  parameters: { layout: 'padded' },
};

export default meta;

type Story = StoryObj<typeof InlineEdit>;

type DemoProps = Omit<
  ComponentProps<typeof InlineEdit>,
  'value' | 'onChange' | 'editing' | 'onEditingChange'
> & { initialValue: string };

/**
 * Компонент управляемый целиком: черновик и режим держит потребитель. Ширина —
 * колонка шторки задачи, поля по бокам — место под выступ подложки на 8px.
 */
const Demo = ({ initialValue, ...props }: DemoProps) => {
  const [value, setValue] = useState(initialValue);
  const [editing, setEditing] = useState(false);
  return (
    <div style={{ maxWidth: 560, padding: '8px 16px' }}>
      <InlineEdit
        {...props}
        value={value}
        onChange={setValue}
        editing={editing}
        onEditingChange={setEditing}
      />
    </div>
  );
};

/** Заголовок карточки: Enter — готово, Esc — откат, пустым не сохраняется (прототип :1096, :1099). */
export const Title: Story = {
  render: () => (
    <Demo
      initialValue="Починить импорт CSV с BOM"
      required
      placeholder="Название задачи"
      editLabel="Нажмите, чтобы изменить название"
    />
  ),
};

/** Описание: Enter — перенос, Cmd/Ctrl+Enter — готово, подсказка под полем (прототип :1102–:1106). */
export const Body: Story = {
  render: () => (
    <Demo
      size="body"
      multiline
      initialValue={
        'Импорт падает на файлах с BOM: первая колонка приходит с мусором.\nПроверить кодировку до парсинга.'
      }
      placeholder="Контекст, ссылки, критерии готовности"
      emptyText="Описание не заполнено — добавьте контекст, чтобы команде было проще подхватить задачу."
      hint="⌘↵ сохранить · Esc отменить"
      editLabel="Нажмите, чтобы изменить описание"
    />
  ),
};

/** Пустое описание: в покое — заглушка цветом --sub (прототип :2612, :2677). */
export const EmptyBody: Story = {
  render: () => (
    <Demo
      size="body"
      multiline
      initialValue=""
      placeholder="Контекст, ссылки, критерии готовности"
      emptyText="Описание не заполнено — добавьте контекст, чтобы команде было проще подхватить задачу."
      hint="⌘↵ сохранить · Esc отменить"
      editLabel="Нажмите, чтобы изменить описание"
    />
  ),
};

/** Архив — только чтение: та же геометрия, без кнопки и наведения. */
export const ReadOnly: Story = {
  render: () => <Demo initialValue="Починить импорт CSV с BOM" readOnly />,
};
