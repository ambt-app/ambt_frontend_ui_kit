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
