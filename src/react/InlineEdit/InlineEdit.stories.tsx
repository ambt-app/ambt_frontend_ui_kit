import { type ComponentProps, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { CommentMention } from '../Comment';
import { Drawer } from '../Drawer';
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
      variant="body"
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
      variant="body"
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

/**
 * В шторке кита. Тело шторки — контейнер прокрутки, и выступ подложки (8px вбок,
 * 4–6px вверх) вместе с кольцом фокуса живёт в его поле. Наведите курсор или
 * пройдите Tab: у подложки, поля правки и кольца видны все четыре края, а вбок
 * тело не прокручивается. Нижние отступы 12 и 18 — раскладка потребителя
 * (прототип :1099, :1106).
 */
const InDrawerDemo = () => {
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState('Починить импорт CSV с BOM');
  const [editingTitle, setEditingTitle] = useState(false);
  const [description, setDescription] = useState(
    'Импорт падает на файлах с BOM: первая колонка приходит с мусором.\nПроверить кодировку до парсинга.',
  );
  const [editingDescription, setEditingDescription] = useState(false);
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
      <Drawer open={open} title="Задача" closeLabel="Закрыть" onClose={() => setOpen(false)}>
        <InlineEdit
          value={title}
          onChange={setTitle}
          editing={editingTitle}
          onEditingChange={setEditingTitle}
          required
          placeholder="Название задачи"
          fieldLabel="Название задачи"
          editLabel="Нажмите, чтобы изменить название"
          style={{ marginBottom: 12 }}
        />
        <InlineEdit
          value={description}
          onChange={setDescription}
          editing={editingDescription}
          onEditingChange={setEditingDescription}
          variant="body"
          multiline
          placeholder="Контекст, ссылки, критерии готовности"
          fieldLabel="Описание"
          emptyText="Описание не заполнено — добавьте контекст, чтобы команде было проще подхватить задачу."
          hint="⌘↵ сохранить · Esc отменить"
          editLabel="Нажмите, чтобы изменить описание"
          style={{ marginBottom: 18 }}
        />
      </Drawer>
    </div>
  );
};

export const InDrawer: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <InDrawerDemo />,
};

/** Предел описания трекера (ADR-069, решение 9) — для демонстрации ошибки. */
const DESCRIPTION_LIMIT = 10_000;
const TOO_LONG = 'Не длиннее 10 000 символов.';

/**
 * Длинное описание в шторке (TW-14.40, TW-14.41): поле растёт по тексту до высоты
 * тела шторки и дальше прокручивается само (`autoGrow`); сверх предела — ошибка
 * под полем (`error`, K-33), Cmd/Ctrl+Enter и уход фокуса не закрывают поле,
 * подсказка без «сохранить», «Сохранить» в подвале погашена. Esc — откат.
 */
const LongDescriptionDemo = ({ initialLength }: { initialLength: number }) => {
  const [open, setOpen] = useState(true);
  const paragraph =
    'Контекст\nТрекер получил MCP-сервер (ADR-069): агенты Claude Code и Cursor работают с задачами по личному токену доступа.\n\n';
  const [description, setDescription] = useState(() =>
    paragraph.repeat(Math.ceil(initialLength / paragraph.length)).slice(0, initialLength),
  );
  const [editing, setEditing] = useState(true);
  const error = description.length > DESCRIPTION_LIMIT ? TOO_LONG : undefined;
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
      <Drawer
        open={open}
        title="Подключить MCP-сервер трекера к шлюзу"
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
        actions={
          <Button variant="primary" disabled={Boolean(error)}>
            Сохранить
          </Button>
        }
      >
        <InlineEdit
          value={description}
          onChange={setDescription}
          editing={editing}
          onEditingChange={setEditing}
          variant="body"
          multiline
          autoGrow
          error={error}
          fieldLabel="Описание"
          hint={error ? 'Esc отменить' : '⌘↵ сохранить · Esc отменить'}
          editLabel="Нажмите, чтобы изменить описание"
          style={{ marginBottom: 18 }}
        />
      </Drawer>
    </div>
  );
};

/** TW-14.40: правка длинного описания — поле до высоты шторки, прокрутка. */
export const LongDescription: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <LongDescriptionDemo initialLength={3000} />,
};

/** K-33, TW-14.41: описание длиннее 10 000 — ошибка под полем, сохранение заблокировано. */
export const ErrorTooLong: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <LongDescriptionDemo initialLength={DESCRIPTION_LIMIT + 40} />,
};

const RichDemo = () => {
  const [value, setValue] = useState('Схема — в [[Комментарии к задачам]], отвечает @Д. Соколова.');
  const [editing, setEditing] = useState(false);
  return (
    <div style={{ maxWidth: 640, padding: 24 }}>
      <InlineEdit
        variant="body"
        multiline
        autoGrow
        value={value}
        onChange={setValue}
        editing={editing}
        onEditingChange={setEditing}
        label="Описание"
        editButtonText="Изменить"
        editButtonLabel="Изменить описание"
        fieldLabel="Описание задачи"
        hint="⌘↵ сохранить · Esc отменить"
        renderValue={() => (
          <>
            Схема — в{' '}
            <a href="#wiki-91" style={{ textDecoration: 'none' }}>
              Комментарии к задачам
            </a>
            , отвечает <CommentMention>@Д. Соколова</CommentMention>.
          </>
        )}
      />
    </div>
  );
};

/**
 * K-45, X-TW.1 (TW-14.53…14.58): в покое — текст с чипами и упоминаниями-
 * ссылками, вход в правку — «Изменить» у подписи; в правке — исходный текст.
 */
export const RichView: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <RichDemo />,
};
