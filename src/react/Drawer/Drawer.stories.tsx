import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { KeyChip } from '../KeyChip';
import { Text } from '../Text';
import { Drawer } from './Drawer';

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
  children,
}: Pick<
  React.ComponentProps<typeof Drawer>,
  'title' | 'heading' | 'subtitle' | 'overline' | 'actions' | 'actionsStart'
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

/**
 * Правка названия: поле лежит в `heading`, внутри того же h2. Шторка при этом
 * называется строкой `title` — имя не меняется, пока в поле набирают текст.
 *
 * Стиль поля — прототип :1096, кроме нижнего поля. `margin: -4px -8px` со всех
 * сторон забирает поля 3/7 и рамку 1, и текст стоит там же, где строка `title`.
 * От рамки поля до тела выходит 16 − 4 = 12, как `margin-bottom:12px` у :1096:
 * 16 от текста до тела даёт кит. Поставишь снизу 12, как в прототипе, — зазор
 * станет 28; поставишь 0 — 16.
 */
export const TaskCardTitleField: Story = {
  render: () => (
    <Demo
      title="Починить импорт CSV с BOM"
      heading={
        <input
          aria-label="Название задачи"
          defaultValue="Починить импорт CSV с BOM"
          style={{
            display: 'block',
            boxSizing: 'border-box',
            width: 'calc(100% + 16px)',
            margin: '-4px -8px',
            padding: '3px 7px',
            border: 'var(--bw) solid var(--accT)',
            borderRadius: 'var(--ri)',
            outline: 'none',
            background: 'var(--s2)',
            boxShadow: 'var(--shI)',
            color: 'inherit',
            font: 'inherit',
            textTransform: 'inherit',
          }}
        />
      }
      overline={taskOverline}
      actionsStart={taskActionsStart}
      actions={taskActions}
    >
      <p style={{ margin: 0 }}>
        При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей
        слетает.
      </p>
    </Demo>
  ),
};
