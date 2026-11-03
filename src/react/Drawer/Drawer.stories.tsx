import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { InlineEdit } from '../InlineEdit';
import { KeyChip } from '../KeyChip';
import { Text } from '../Text';
import { Textarea } from '../Textarea';
import { Drawer } from './Drawer';
import { DrawerContent } from './DrawerContent';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Drawer> = {
  title: 'UI/Drawer',
  component: Drawer,
  parameters: {
    // Шторка сама себе раскладка: слой `fixed` от правого края и до `--ovL`.
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Drawer>;

/**
 * Шторка открывается кнопкой: `open` — намерение потребителя, а выход панель
 * доигрывает сама, поэтому смотреть её имеет смысл в движении, а не статикой.
 */
const Demo = ({
  title,
  heading,
  subtitle,
  overline,
  actions,
  actionsStart,
  dock,
  children,
}: Pick<
  React.ComponentProps<typeof Drawer>,
  'title' | 'heading' | 'subtitle' | 'overline' | 'actions' | 'actionsStart' | 'dock'
> & {
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
      <Drawer
        open={open}
        title={title}
        heading={heading}
        subtitle={subtitle}
        overline={overline}
        actions={actions}
        actionsStart={actionsStart}
        dock={dock}
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
      >
        {children}
      </Drawer>
    </div>
  );
};

/** Шторка организации: заголовок и метастрока, длинное содержимое прокручивается. */
export const Organization: Story = {
  render: () => (
    <Demo title="Ambt Dev" subtitle="Организация · 12 человек · 3 отдела">
      {Array.from({ length: 30 }, (_, index) => `Строка состава ${index + 1}`).map((line) => (
        <p key={line} style={{ margin: '0 0 12px' }}>
          {line}
        </p>
      ))}
    </Demo>
  ),
};

/** Ряд над заголовком карточки задачи: ключ, ⧉ и статус (прототип :1085–1092). */
const taskOverline = (
  <>
    <KeyChip variant="plain" size={12.5}>
      DEV-14
    </KeyChip>
    <Button variant="link" tone="muted" aria-label="Скопировать ссылку на задачу">
      ⧉
    </Button>
    <Button size="small" variant="secondary">
      В работе
    </Button>
  </>
);

/**
 * Левая группа подвала (прототип :1134–1135): ссылка «→ В архив» и пометка
 * «не сохранено». Краска и отступ 8 слева у пометки — раскладка потребителя.
 */
const taskActionsStart = (
  <>
    <Button variant="link" tone="muted">
      → В архив
    </Button>
    <Text
      as="span"
      variant="mono-caps"
      role="status"
      style={{ marginLeft: 8, color: 'var(--warn)' }}
    >
      не сохранено
    </Text>
  </>
);

const taskActions = (
  <>
    <Button variant="secondary">Отмена</Button>
    <Button>Сохранить</Button>
  </>
);

/**
 * Карточка задачи (прототип :1082–1139): над заголовком ряд — ключ, ⧉, статус и
 * «Закрыть ✕» у правого края; заголовок под рядом на всю ширину. Подвал кит
 * собирает сам: «→ В архив» и «не сохранено» — левая группа, «Отмена» и
 * «Сохранить» — правая. Подвал прибит к низу: прокручивается только тело.
 */
export const TaskCard: Story = {
  render: () => (
    <Demo
      title="Починить импорт CSV с BOM"
      overline={taskOverline}
      actionsStart={taskActionsStart}
      actions={taskActions}
    >
      {Array.from({ length: 24 }, (_, index) => `Событие ${index + 1}`).map((line) => (
        <p key={line} style={{ margin: '0 0 12px' }}>
          {line}
        </p>
      ))}
    </Demo>
  ),
};

const TaskCardEditingDemo = () => {
  const [title, setTitle] = useState('Починить импорт CSV с BOM');
  const [editingTitle, setEditingTitle] = useState(false);
  const [description, setDescription] = useState(
    'При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей слетает.',
  );
  const [editingDescription, setEditingDescription] = useState(false);

  return (
    <Demo
      title="Починить импорт CSV с BOM"
      heading={
        <InlineEdit
          value={title}
          onChange={setTitle}
          editing={editingTitle}
          onEditingChange={setEditingTitle}
          placeholder="Название задачи"
          fieldLabel="Название задачи"
          editLabel="Нажмите, чтобы изменить название"
          required
        />
      }
      overline={taskOverline}
      actionsStart={taskActionsStart}
      actions={taskActions}
    >
      <InlineEdit
        variant="body"
        multiline
        value={description}
        onChange={setDescription}
        editing={editingDescription}
        onEditingChange={setEditingDescription}
        placeholder="Контекст, ссылки, критерии готовности"
        fieldLabel="Описание задачи"
        emptyText="Описание не заполнено"
        hint="⌘↵ сохранить · Esc отменить"
        editLabel="Нажмите, чтобы изменить описание"
        style={{ marginBottom: 18 }}
      />
    </Demo>
  );
};

/**
 * Правка на месте: `InlineEdit` названия лежит в `heading`, описания — в теле.
 * Заголовок с полем — `div` с ролью heading уровня 2: у `h2` модель содержимого
 * только фразовая. Шторка называется строкой `title` — сохранённым названием, —
 * и имя не меняется, пока в поле набирают текст.
 *
 * Коробка названия гасит свои поле и рамку со всех сторон (`-4px -8px`, прототип
 * :1096, :1099), поэтому от текста до тела 16 — и в покое, и в правке. Нижние
 * поля описания — 18 в покое, 6 + подсказка + 18 в правке (:1102–:1106) —
 * раскладка потребителя.
 */
export const TaskCardEditing: Story = {
  render: () => <TaskCardEditingDemo />,
};

/**
 * Поле комментария над подвалом (`dock`, NF-07.1…07.4): лента прокручивается,
 * поле и подвал стоят на месте. На 375 шторка держится над экранной
 * клавиатурой — поле и «Отмена / Сохранить» видны над ней. Поле растёт по
 * тексту от одной строки (44) до восьми.
 */
export const TaskCardWithComposer: Story = {
  render: () => (
    <Demo
      title="Починить импорт CSV с BOM"
      overline={taskOverline}
      actionsStart={taskActionsStart}
      actions={taskActions}
      dock={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Textarea
            aria-label="Комментарий"
            placeholder="Написать комментарий…"
            autoGrow
            rows={1}
            maxRows={8}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button disabled>Отправить</Button>
          </div>
        </div>
      }
    >
      {Array.from({ length: 24 }, (_, index) => `Комментарий ${index + 1}`).map((line) => (
        <p key={line} style={{ margin: '0 0 12px' }}>
          {line}
        </p>
      ))}
    </Demo>
  ),
};

/**
 * Узкая шторка `width="narrow"` — 440 (K-42), под карточку человека (ADR-074). На
 * ≤ 767 панель во всю ширину, как и обычная.
 */
export const Narrow: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ padding: 24 }}>
        <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
        <Drawer
          open={open}
          width="narrow"
          title="Дарья Соколова"
          subtitle="Разработка · Администратор"
          closeLabel="Закрыть"
          onClose={() => setOpen(false)}
        >
          <Text>Карточка человека: аватар, почта, отдел, роль и блоки продуктов.</Text>
        </Drawer>
      </div>
    );
  },
};

/**
 * Экспоз шторки задачи в хосте (ADR-074, решение 3): хост рисует `Drawer flush`,
 * содержимое — `DrawerContent` с шапкой карточки. Вид — как у `TaskCard`.
 */
export const FlushWithContent: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ padding: 24 }}>
        <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
        <Drawer
          open={open}
          flush
          title="Починить импорт CSV с BOM"
          closeLabel="Закрыть"
          onClose={() => setOpen(false)}
        >
          <DrawerContent
            title="Починить импорт CSV с BOM"
            overline={taskOverline}
            actionsStart={taskActionsStart}
            actions={taskActions}
            closeLabel="Закрыть"
            onClose={() => setOpen(false)}
          >
            <Text>
              При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей
              слетает.
            </Text>
          </DrawerContent>
        </Drawer>
      </div>
    );
  },
};
