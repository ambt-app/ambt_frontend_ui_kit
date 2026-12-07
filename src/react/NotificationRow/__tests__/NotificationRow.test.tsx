import { TrackerServiceIcon } from '@ambt-app/icons/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, notificationRowClassNames as c } from '../../../core';
import { TaskChip } from '../../TaskChip';
import { NotificationRow } from '../NotificationRow';

const TRACKER = { icon: <TrackerServiceIcon />, label: 'Трекер' };
const TASK = {
  taskKey: 'DEV-14',
  title: 'Перенести стенд авторизации на новый кластер',
  type: 'task' as const,
  typeLabel: 'Задача',
};

describe('NotificationRow', () => {
  it('is one button named by its whole text', () => {
    const onClick = vi.fn();
    render(
      <NotificationRow
        who="Д. Соколова"
        event="упоминание в комментарии"
        avatar={{ initials: 'ДС' }}
        product={TRACKER}
        task={TASK}
        quote="@К. Кузнецова, посмотри конфиг прокси"
        time="12 мин назад"
        unread
        unreadLabel="Не прочитано"
        onClick={onClick}
      />,
    );

    const row = screen.getByRole('button');
    expect(row).toHaveAttribute('type', 'button');
    expect(row).toHaveClass(c.root, c.unread);
    expect(row).toHaveAccessibleName(
      'Д. Соколова · упоминание в комментарии. Задача DEV-14 · Перенести стенд авторизации на новый кластер. @К. Кузнецова, посмотри конфиг прокси. Трекер 12 мин назад. Не прочитано',
    );
    fireEvent.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('draws the actor plate 32 hidden from screen readers', () => {
    const { container } = render(
      <NotificationRow
        who="М. Орлов"
        event="вы назначены исполнителем"
        avatar={{ initials: 'МО' }}
        time="14:32"
      />,
    );

    const plate = container.querySelector(`.${avatarClassNames.root}`);
    expect(plate).toHaveClass(avatarClassNames.size32, avatarClassNames.primary);
    expect(plate).toHaveAttribute('aria-hidden', 'true');
    expect(plate).toHaveTextContent('МО');
  });

  it('read row: no dot, regular weight class', () => {
    render(<NotificationRow who="М. Орлов" event="вы больше не исполнитель" time="26 сен" />);

    expect(screen.getByRole('button')).not.toHaveClass(c.unread);
    expect(screen.queryByRole('img', { name: 'Unread' })).toBeNull();
  });

  // «Система · срок завтра»: плашка со значком продукта.
  it('uses the product icon on the system plate', () => {
    const { container } = render(
      <NotificationRow
        who="Система"
        event="срок завтра, 6 окт"
        product={TRACKER}
        task={TASK}
        time="09:00"
      />,
    );

    const system = container.querySelector(`.${c.system}`);
    expect(system).toHaveAttribute('aria-hidden', 'true');
    expect(system?.querySelector('svg')).not.toBeNull();
    expect(container.querySelector(`.${avatarClassNames.root}`)).toBeNull();
  });

  // Незнакомый продукт (ADR-065, р. 10): общий текст, колокольчик, без задачи и продукта.
  it('renders an unknown product with a bell and the event alone', () => {
    const { container } = render(<NotificationRow event="Новое уведомление" time="5 мин назад" />);

    expect(container.querySelector(`.${c.title}`)).toHaveTextContent(/^Новое уведомление\.$/);
    expect(container.querySelector(`.${c.system} svg`)).not.toBeNull();
    expect(container.querySelector(`.${c.task}`)).toBeNull();
    expect(container.querySelector(`.${c.product}`)).toBeNull();
  });

  it('omits the quote, colours the type and drops a purged title', () => {
    const { container } = render(
      <NotificationRow
        who="М. Орлов"
        event="вы назначены исполнителем"
        task={{ taskKey: 'OPS-12', type: 'bug', typeLabel: 'Баг' }}
        time="14:32"
      />,
    );

    expect(container.querySelector(`.${c.quote}`)).toBeNull();
    expect(screen.getByRole('img', { name: 'Баг' })).toHaveClass(c.type, c.typeBug);
    expect(container.querySelector(`.${c.taskTitle}`)).toBeNull();
  });

  it('loosens a quote with chips', () => {
    const { container } = render(
      <NotificationRow
        who="Е. Васильева"
        event="новый комментарий"
        quote={
          <>
            Готово, ждём только{' '}
            <TaskChip
              size="compact"
              taskKey="DEV-31"
              title="Отключить старый кластер"
              type="task"
            />
          </>
        }
        time="40 мин назад"
      />,
    );

    expect(container.querySelector(`.${c.quote}`)).toHaveClass(c.quoteRich);
    // Чип в строке-кнопке — не ссылка.
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('writes machine time when given', () => {
    const { container } = render(
      <NotificationRow event="x" time="вчера, 18:40" dateTime="2026-10-05T18:40:00+03:00" />,
    );

    expect(container.querySelector('time')).toHaveAttribute(
      'datetime',
      '2026-10-05T18:40:00+03:00',
    );
  });

  it('masks a task the reader cannot see (NF-31.9)', () => {
    const { container } = render(
      <NotificationRow
        masked
        who="Д. Соколова"
        avatar={{ initials: 'ДС' }}
        event="Задача недоступна"
        task={{ taskKey: 'FIN-3', title: 'Счета', type: 'task', typeLabel: 'Задача' }}
        quote="секрет"
        time="сегодня, 13:10"
        unread
        unreadLabel="Не прочитано"
        aria-label="FIN-3 · Счета"
        aria-describedby="leak"
      />,
    );
    const row = screen.getByRole('button');
    expect(row).toHaveClass(c.masked);
    expect(row).not.toHaveAttribute('aria-label');
    expect(row).not.toHaveAttribute('aria-describedby');
    expect(row).toHaveTextContent('Задача недоступна');
    expect(row).not.toHaveTextContent('FIN-3');
    expect(row).not.toHaveTextContent('Д. Соколова');
    expect(row).not.toHaveTextContent('секрет');
    expect(container.querySelector(`.${c.lock}`)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Не прочитано' })).toBeInTheDocument();
  });
});
