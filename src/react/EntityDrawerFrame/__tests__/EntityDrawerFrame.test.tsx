import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EntityDrawerState } from '../../EntityDrawerState';
import { EntityDrawerFrame, EntityDrawerHeading } from '../EntityDrawerFrame';

/** Рама шторки сущности (K-48; NF-15, WK-32). */
describe('EntityDrawerFrame', () => {
  it('draws the heading, the actions before «Close ✕» and the body', async () => {
    const onClose = vi.fn();
    render(
      <EntityDrawerFrame
        header={
          <EntityDrawerHeading
            overline="Разработка"
            title="Протокол встречи"
            meta="Д. Соколова · изменена вчера"
            titleId="page-title"
          />
        }
        actions={<a href="/wiki/p/21">Открыть в вики</a>}
        onClose={onClose}
        closeLabel="Закрыть"
      >
        <p>Текст страницы</p>
      </EntityDrawerFrame>,
    );

    const title = screen.getByRole('heading', { level: 2, name: 'Протокол встречи' });
    expect(title).toHaveAttribute('id', 'page-title');
    expect(title).toHaveClass('ambt-entity-frame__title');
    expect(screen.getByText('Разработка')).toHaveClass('ambt-entity-frame__overline');
    expect(screen.getByText('Д. Соколова · изменена вчера')).toHaveClass('ambt-entity-frame__meta');

    const close = screen.getByRole('button', { name: 'Закрыть' });
    const link = screen.getByRole('link', { name: 'Открыть в вики' });
    expect(link.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Текст страницы').parentElement).toHaveClass('ambt-entity-frame__body');
  });

  it('keeps only «Close ✕» without a header and names it by closeAriaLabel', () => {
    const { container } = render(
      <EntityDrawerFrame onClose={() => undefined} closeAriaLabel="Закрыть шторку" />,
    );
    expect(container.querySelector('.ambt-entity-frame__header')).toBeNull();
    expect(screen.getByRole('button', { name: 'Закрыть шторку' })).toHaveTextContent('Close ✕');
  });

  it('draws a heading without overline and meta as the title alone', () => {
    const { container } = render(<EntityDrawerHeading title="DEV-14" />);
    expect(container.querySelector('.ambt-entity-frame__overline')).toBeNull();
    expect(container.querySelector('.ambt-entity-frame__meta')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('DEV-14');
  });
});

/** Состояние внутри рамы — без своих полей и «Закрыть» (K-48, K-43). */
describe('EntityDrawerState framed={false}', () => {
  it('keeps one «Close ✕» — the frame one — and the live region in the body', () => {
    render(
      <EntityDrawerFrame onClose={() => undefined} closeLabel="Закрыть">
        <EntityDrawerState state="noAccess" framed={false} onClose={() => undefined} />
      </EntityDrawerFrame>,
    );
    expect(screen.getAllByRole('button', { name: /Закрыть|Close/ })).toHaveLength(1);
    const status = screen.getByRole('status');
    expect(status.closest('.ambt-entity-state')).toHaveClass('ambt-entity-state--inline');
    expect(document.querySelector('.ambt-entity-state__head')).toBeNull();
  });

  it('keeps the head skeleton while loading and the entity header when given', () => {
    const { container, rerender } = render(
      <EntityDrawerState state="loading" framed={false} shape="page" />,
    );
    expect(container.querySelector('.ambt-entity-state__head')).not.toBeNull();

    rerender(<EntityDrawerState state="trashed" framed={false} header={<span>Протокол</span>} />);
    expect(container.querySelector('.ambt-entity-state__head')).toHaveTextContent('Протокол');
  });
});

// Ревью #128: своя раскладка держит шапку и без «Закрыть» и сведений — её поля
// 26 сверху — отступ панели, как в 1.26.0.
describe('EntityDrawerState framed by default', () => {
  it('keeps the head without onClose and header', () => {
    const { container } = render(<EntityDrawerState state="error" onRetry={() => undefined} />);
    expect(container.querySelector('.ambt-entity-state__head')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Close/ })).toBeNull();
  });
});
