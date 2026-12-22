import { ArchiveIcon, HistoryIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Avatar } from '../Avatar';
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
    tone: {
      control: 'inline-radio',
      options: ['info', 'warning', 'danger', 'neutral', 'notice', 'unread'],
    },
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

/** Ширины колонки страницы вики: 1440 — 720, 375 — 343 (поля 16). */
const PAGE_WIDTHS = [720, 343] as const;

const takeover = (
  <Button size="small" variant="secondary" tone="default">
    Забрать правку
  </Button>
);

/**
 * K-26 — плашка над страницей вики (WK-17, WK-19, WK-29.5). Одна форма: слева
 * аватар 24 или иконка 18, справа кнопки `small`; «не правит» — рамка --warn
 * (`attention`). Узко кнопки уходят второй строкой.
 */
export const Notice: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      {PAGE_WIDTHS.map((width) => (
        <div key={width} style={{ display: 'flex', flexDirection: 'column', gap: 16, width }}>
          <Banner
            tone="notice"
            icon={<Avatar size={24}>КК</Avatar>}
            title="Сейчас правит К. Кузнецова · с 14:05"
          />
          <Banner
            tone="notice"
            attention
            icon={<Avatar size={24}>КК</Avatar>}
            title="К. Кузнецова не правит с 14:20"
            action={takeover}
          />
          <Banner
            tone="notice"
            icon={<Avatar size={24}>ТА</Avatar>}
            title="Правка передана: Т. Алиев"
          />
          <Banner
            tone="notice"
            icon={<HistoryIcon width={18} height={18} />}
            title="Вы смотрите версию 9 от 26 авг"
            action={
              <>
                <Button size="small">Восстановить эту версию</Button>
                <Button size="small" variant="secondary" tone="default">
                  К текущей версии
                </Button>
              </>
            }
          />
          <Banner
            tone="notice"
            icon={<ArchiveIcon width={18} height={18} />}
            title="Пространство «Разработка» в архиве — страницы только для чтения"
          />
        </div>
      ))}
    </div>
  ),
};

const unreadActions = (
  <>
    <Button variant="link">Перейти</Button>
    <Button variant="link">Отметить прочитанным</Button>
  </>
);

/**
 * Плашка новых сообщений над лентой чата (ADR-105, решение 3; CH-10.4.2 и CH-10.4.3):
 * непрочитанных больше окна. Справа текстовые кнопки `link`; на 375 они уходят второй строкой.
 */
export const Unread: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      {[720, 343].map((width) => (
        <div key={width} style={{ width }}>
          <Banner tone="unread" title="Новые сообщения с 09:12" action={unreadActions} />
        </div>
      ))}
    </div>
  ),
};
