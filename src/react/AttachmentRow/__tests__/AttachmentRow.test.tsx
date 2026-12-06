import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { attachmentRowClassNames } from '../../../core';
import { AttachmentRow } from '../AttachmentRow';

const inList = (row: ReactElement) => render(<ul>{row}</ul>);

describe('AttachmentRow (react)', () => {
  // WK-10.1: готово, чтение — мета и «Открыть».
  it('reads the whole name and opens the file in a new tab', () => {
    inList(
      <AttachmentRow
        name="svc-tracker-архитектура.pdf"
        meta="2,4 МБ · К. Кузнецова · 2 окт"
        action={{
          label: 'Открыть',
          ariaLabel: 'Открыть svc-tracker-архитектура.pdf',
          href: '/files/1',
          target: '_blank',
          rel: 'noopener',
        }}
      />,
    );

    const row = screen.getByRole('listitem');
    expect(row).toHaveTextContent('svc-tracker-архитектура.pdf');
    expect(row.querySelector(`.${attachmentRowClassNames.head}`)).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(row).toHaveTextContent('2,4 МБ · К. Кузнецова · 2 окт');
    const open = within(row).getByRole('link', { name: 'Открыть svc-tracker-архитектура.pdf' });
    expect(open).toHaveAttribute('href', '/files/1');
    expect(open).toHaveAttribute('target', '_blank');
  });

  // WK-10.2: в правке — «Удалить».
  it('offers the deletion only with a handler', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    inList(
      <AttachmentRow
        name="метрики.xlsx"
        meta="88 КБ"
        deleteLabel="Удалить"
        deleteAriaLabel="Удалить метрики.xlsx"
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Удалить метрики.xlsx' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  // WK-10.3: загрузка — полоса с процентами и «Отменить».
  it('shows the upload progress and cancels it', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    inList(
      <AttachmentRow
        name="требования.docx"
        status="uploading"
        progress={64}
        progressText="1,1 МБ · 64 %"
        progressLabel="Загрузка требования.docx"
        cancelLabel="Отменить"
        cancelAriaLabel="Отменить загрузку требования.docx"
        onCancel={onCancel}
        meta="не показывается"
      />,
    );

    const bar = screen.getByRole('progressbar', { name: 'Загрузка требования.docx' });
    expect(bar).toHaveAttribute('aria-valuenow', '64');
    expect(screen.getByText('1,1 МБ · 64 %')).toBeInTheDocument();
    expect(screen.queryByText('не показывается')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Отменить загрузку требования.docx' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  // WK-10.7: сбой — «Не загрузился», «Повторить», «Отменить».
  it('reports a failed upload with retry and cancel', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    inList(
      <AttachmentRow
        name="логи-стенда-07-10.zip"
        status="error"
        errorText="Не загрузился"
        retryLabel="Повторить"
        retryAriaLabel="Повторить загрузку логи-стенда-07-10.zip"
        onRetry={onRetry}
        cancelLabel="Отменить"
        onCancel={() => undefined}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Не загрузился');
    // Имя с файлом: два сбоя подряд не дают двух одинаковых «Повторить».
    await user.click(
      screen.getByRole('button', { name: 'Повторить загрузку логи-стенда-07-10.zip' }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Отменить' })).toBeInTheDocument();
  });
});

describe('AttachmentRow — task attachments (NF-30)', () => {
  const NAME = 'редирект-после-входа.png';
  const META = '286 КБ · Д. Соколова · сегодня, 14:20';

  it('makes the name the action, links «from a comment» and opens «…»', async () => {
    const onOpen = vi.fn();
    const onOrigin = vi.fn();
    const onMore = vi.fn();
    inList(
      <AttachmentRow
        name={NAME}
        meta={META}
        nameAction={{ ariaLabel: `Открыть картинку ${NAME}`, onClick: onOpen }}
        origin={{
          label: 'из комментария',
          ariaLabel: `из комментария — перейти к комментарию с файлом ${NAME}`,
          href: '?comment=1',
          onClick: onOrigin,
        }}
        onMore={onMore}
        moreLabel={`Действия с файлом «${NAME}»`}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: `Открыть картинку ${NAME}` }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    const origin = screen.getByRole('link', {
      name: `из комментария — перейти к комментарию с файлом ${NAME}`,
    });
    expect(origin).toHaveAttribute('href', '?comment=1');
    const more = screen.getByRole('button', { name: `Действия с файлом «${NAME}»` });
    expect(more).toHaveAttribute('aria-haspopup', 'menu');
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.click(more);
    expect(onMore).toHaveBeenCalledWith(more);
    expect(screen.getByRole('listitem')).toHaveTextContent(META);
  });

  it('downloads by the name link', () => {
    inList(
      <AttachmentRow
        name="nginx-auth.conf"
        meta="4 КБ"
        nameAction={{
          ariaLabel: 'Скачать nginx-auth.conf',
          href: '/f/2',
          download: 'nginx-auth.conf',
        }}
      />,
    );
    const link = screen.getByRole('link', { name: 'Скачать nginx-auth.conf' });
    expect(link).toHaveAttribute('download', 'nginx-auth.conf');
  });

  it('is one 44 target with name, meta and origin as text on 375', () => {
    inList(
      <AttachmentRow
        presentation="sheet"
        name={NAME}
        meta={META}
        nameAction={{ ariaLabel: `Открыть картинку ${NAME}`, onClick: vi.fn() }}
        origin={{ label: 'из комментария', onClick: vi.fn() }}
        onMore={vi.fn()}
        moreLabel="Действия"
      />,
    );
    const row = screen.getByRole('listitem');
    expect(row).toHaveClass(attachmentRowClassNames.sheet);
    expect(
      screen.getByRole('button', { name: `Открыть картинку ${NAME} · ${META} · из комментария` }),
    ).toBeInTheDocument();
    expect(within(row).queryByRole('link')).toBeNull();
    expect(within(row).getAllByRole('button')).toHaveLength(2);
  });

  it('shows the queue with an empty bar', () => {
    inList(
      <AttachmentRow
        name="логи-стенда-05-10.zip"
        status="queued"
        progress={40}
        progressText="18,2 МБ · в очереди"
        progressLabel="Загрузка логи-стенда-05-10.zip"
        onCancel={vi.fn()}
        cancelLabel="Отменить"
      />,
    );
    expect(
      screen.getByRole('progressbar', { name: 'Загрузка логи-стенда-05-10.zip' }),
    ).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('18,2 МБ · в очереди')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отменить' })).toBeInTheDocument();
  });

  it('refuses without retry when the storage is full', () => {
    inList(
      <AttachmentRow
        name="логи-стенда-05-10.zip"
        status="error"
        errorText="Не загрузился"
        onCancel={vi.fn()}
        cancelLabel="Убрать"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Не загрузился');
    expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Убрать' })).toBeInTheDocument();
  });

  it('removes a ready draft under the comment field and is compact', async () => {
    const onRemove = vi.fn();
    inList(
      <AttachmentRow
        density="compact"
        name="nginx-auth-fixed.conf"
        meta="4 КБ"
        onRemove={onRemove}
        removeLabel="Убрать"
        removeAriaLabel="Убрать nginx-auth-fixed.conf"
      />,
    );
    expect(screen.getByRole('listitem')).toHaveClass(attachmentRowClassNames.compact);
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Убрать nginx-auth-fixed.conf' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe('AttachmentRow — name for screen readers', () => {
  it('keeps the full name when the row with nameAction is not ready', () => {
    inList(
      <AttachmentRow
        name="nginx-auth.conf"
        status="error"
        errorText="Не загрузился"
        nameAction={{ ariaLabel: 'Скачать nginx-auth.conf', href: '/f' }}
        onCancel={vi.fn()}
        cancelLabel="Убрать"
      />,
    );
    const row = screen.getByRole('listitem');
    expect(row.querySelector(`.${attachmentRowClassNames.fullName}`)).toHaveTextContent(
      'nginx-auth.conf',
    );
    expect(within(row).queryByRole('link')).toBeNull();
  });
});
