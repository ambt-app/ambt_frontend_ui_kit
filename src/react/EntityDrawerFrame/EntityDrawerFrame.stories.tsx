import { OpenFullIcon, SpaceIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { EntityDrawerState } from '../EntityDrawerState';
import { EntityDrawerFrame, EntityDrawerHeading } from './EntityDrawerFrame';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof EntityDrawerFrame> = {
  title: 'UI/EntityDrawerFrame',
  component: EntityDrawerFrame,
  parameters: { layout: 'fullscreen' },
  args: { closeLabel: 'Закрыть', onClose: () => {} },
  decorators: [
    (Story) => (
      <div style={{ width: 760, maxWidth: '100%', height: 560, border: '1px solid var(--line)' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof EntityDrawerFrame>;

const LONG =
  'Протокол встречи по переносу шлюза на новый маршрут: решения, сроки, ответственные, открытые вопросы по миграции 00020 и порядок выката двух прогонов — сначала сервисы, потом фронты';

const body = <p style={{ margin: 0 }}>Текст страницы — тот же оформленный текст, колонка 700.</p>;

/** K-48: только заголовок — шторка задачи (NF-15). */
export const TitleOnly: Story = {
  args: {
    header: <EntityDrawerHeading title="Перевести шлюз на новый маршрут" />,
    children: body,
  },
};

/** K-48: надзаголовок, заголовок и строка — шторка страницы (WK-32.1). */
export const PageHeading: Story = {
  args: {
    header: (
      <EntityDrawerHeading
        overline={
          <>
            <SpaceIcon width={14} height={14} aria-hidden="true" />
            Разработка
          </>
        }
        title="Протокол встречи 07.11"
        meta="Д. Соколова · изменена вчера"
      />
    ),
    actions: (
      <Button variant="secondary" tone="default" size="small" icon={<OpenFullIcon />}>
        Открыть в вики
      </Button>
    ),
    children: body,
  },
};

/** K-48: заголовок в 200 знаков переносится, а не режется. */
export const LongTitle: Story = {
  args: {
    header: <EntityDrawerHeading overline="Разработка" title={LONG} meta="М. Орлов · сегодня" />,
    children: body,
  },
};

/** K-48 + K-43: загрузка и отказ внутри рамы — «Закрыть ✕» у рамы, одна. */
export const WithState: Story = {
  args: {
    children: (
      <EntityDrawerState
        state="noAccess"
        framed={false}
        title="Нет доступа к странице"
        description="Попросите доступ у администратора пространства."
      />
    ),
  },
};
