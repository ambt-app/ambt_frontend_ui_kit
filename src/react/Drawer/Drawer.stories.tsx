import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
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
  subtitle,
  overline,
  actions,
  children,
}: Pick<React.ComponentProps<typeof Drawer>, 'title' | 'subtitle' | 'overline' | 'actions'> & {
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ padding: 24 }}>
      <Button onClick={() => setOpen(true)}>Открыть шторку</Button>
      <Drawer
        open={open}
        title={title}
        subtitle={subtitle}
        overline={overline}
        actions={actions}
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

/**
 * Карточка задачи: над заголовком — интерактивная строка со ключом и статусом,
 * внизу — подвал с кнопками. Ровно для этого у шапки слот, а не строка.
 */
export const TaskCard: Story = {
  render: () => (
    <Demo
      title="Починить импорт CSV с BOM"
      overline={
        <span style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <span style={{ fontFamily: 'var(--fm)', fontSize: 12.5, color: 'var(--accT)' }}>
            DEV-14
          </span>
          <Button size="small" variant="secondary">
            В работе
          </Button>
        </span>
      }
      actions={
        <div
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            padding: '16px 0',
            borderTop: 'var(--bw) solid var(--line)',
          }}
        >
          <Button variant="ghost" size="small">
            → В архив
          </Button>
          <span style={{ flex: 1 }} />
          <Button variant="secondary" size="small">
            Отмена
          </Button>
          <Button size="small">Сохранить</Button>
        </div>
      }
    >
      <p style={{ margin: 0 }}>
        При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей
        слетает.
      </p>
    </Demo>
  ),
};
