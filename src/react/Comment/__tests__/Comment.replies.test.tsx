import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commentClassNames } from '../../../core';
import { Comment } from '../Comment';
import type { CommentProps } from '../model/types';

const base: CommentProps = {
  author: 'Д. Соколова',
  initials: 'ДС',
  time: '12 мин назад',
  timeTitle: '5 октября 2026, 14:20',
};

const ru = {
  replyLabel: 'Ответить',
  editLabel: 'Изменить',
  deleteLabel: 'Удалить',
  replyPrefix: 'Ответ',
  deletedLabel: 'Комментарий удалён',
} as const;

describe('Comment — ответы (ADR-082, NF-21)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // NF-21.1: «Ответить» перед «Изменить» и «Удалить».
  it('puts «Reply» before «Edit» and «Delete» and calls onReply', async () => {
    const onReply = vi.fn();
    render(
      <Comment {...base} {...ru} onReply={onReply} onEdit={() => {}} onDelete={() => {}}>
        Текст
      </Comment>,
    );

    const article = screen.getByRole('article');
    const names = within(article)
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(names).toEqual(['Ответить', 'Изменить', 'Удалить']);

    await userEvent.click(screen.getByRole('button', { name: 'Ответить' }));
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it('has no «Reply» without a handler (archive, stub thread)', () => {
    render(
      <Comment {...base} {...ru} onDelete={() => {}}>
        Текст
      </Comment>,
    );

    expect(screen.queryByRole('button', { name: 'Ответить' })).toBeNull();
  });

  // Доступное имя ответа — «Ответ · Т. Алиев, 5 октября 2026, 14:23».
  it('names a reply with the prefix and marks it', () => {
    render(
      <Comment {...base} {...ru} reply author="Т. Алиев" timeTitle="5 октября 2026, 14:23">
        Ответ
      </Comment>,
    );

    const article = screen.getByRole('article', {
      name: 'Ответ · Т. Алиев, 5 октября 2026, 14:23',
    });
    expect(article).toHaveClass(commentClassNames.reply);
  });

  // Ветка и поле ответа — после корня, корень — по-прежнему article с атрибутами.
  it('draws the thread and the reply field after the root article', () => {
    const { container } = render(
      <Comment
        {...base}
        {...ru}
        data-testid="root"
        replies={
          <Comment {...base} {...ru} reply author="Т. Алиев">
            Ответ
          </Comment>
        }
        replyField={<textarea aria-label="Ответ" />}
      >
        Корень
      </Comment>,
    );

    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('ARTICLE');
    // Одним блоком (ревью #147): зазор ленты-колонки не встаёт между корнем и веткой.
    expect(container.childElementCount).toBe(1);
    expect(root.parentElement).toHaveClass(commentClassNames.thread);
    const thread = container.querySelector(`.${commentClassNames.replies}`);
    expect(thread?.previousElementSibling).toBe(root);
    expect(within(thread as HTMLElement).getByRole('article')).toHaveAccessibleName(
      'Ответ · Т. Алиев, 5 октября 2026, 14:20',
    );
    const field = container.querySelector(`.${commentClassNames.replyField}`);
    expect(field?.previousElementSibling).toBe(thread);
    expect(within(field as HTMLElement).getByRole('textbox', { name: 'Ответ' })).toBeTruthy();
  });

  it('stays a single article without a thread', () => {
    const { container } = render(<Comment {...base}>Текст</Comment>);

    expect(container.childElementCount).toBe(1);
    expect(container.firstElementChild?.tagName).toBe('ARTICLE');
  });

  // NF-21.7, NF-21.8: «Показать ещё N ответов» под текстом корня, занята — колесо и aria-busy.
  it('shows «Show more replies» inside the root and marks it busy', async () => {
    const onShowMoreReplies = vi.fn();
    const { rerender } = render(
      <Comment
        {...base}
        moreRepliesLabel="Показать ещё 31 ответ"
        onShowMoreReplies={onShowMoreReplies}
      >
        Корень
      </Comment>,
    );

    const more = within(screen.getByRole('article')).getByRole('button', {
      name: 'Показать ещё 31 ответ',
    });
    await userEvent.click(more);
    expect(onShowMoreReplies).toHaveBeenCalledTimes(1);

    rerender(
      <Comment
        {...base}
        moreRepliesLabel="Показать ещё 31 ответ"
        onShowMoreReplies={onShowMoreReplies}
        moreRepliesLoading
      >
        Корень
      </Comment>,
    );
    expect(screen.getByRole('button', { name: 'Показать ещё 31 ответ' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  // NF-21.10: заглушка — без автора, времени, действий и реакций; ветка под ней.
  it('draws the stub of a deleted root without author, time, actions and reactions', () => {
    const { container } = render(
      <Comment
        {...base}
        {...ru}
        deleted
        onReply={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
        reactions={<span>чипы</span>}
        replies={
          <Comment {...base} {...ru} reply author="Т. Алиев">
            Ответ
          </Comment>
        }
      >
        Текст
      </Comment>,
    );

    const stub = screen.getByRole('article', { name: 'Комментарий удалён' });
    expect(stub).toHaveClass(commentClassNames.deleted);
    expect(within(stub).queryByRole('button')).toBeNull();
    expect(within(stub).queryByText('Д. Соколова')).toBeNull();
    expect(within(stub).queryByText('12 мин назад')).toBeNull();
    expect(within(stub).queryByText('Текст')).toBeNull();
    expect(within(stub).queryByText('чипы')).toBeNull();
    expect(stub.querySelector(`.${commentClassNames.ghost} svg`)).not.toBeNull();
    expect(container.querySelector(`.${commentClassNames.replies}`)).not.toBeNull();
  });
});

describe('Comment — реакции и узкая ширина (ADR-083, NF-21.3)', () => {
  afterEach(cleanup);

  it('puts the reactions row under the text', () => {
    render(
      <Comment {...base} {...ru} onReply={() => {}} reactions={<div data-testid="rx" />}>
        Текст
      </Comment>,
    );

    const rx = screen.getByTestId('rx');
    expect(rx.previousElementSibling).toHaveClass(commentClassNames.body);
  });

  // Реакций нет — кнопка в шапке перед «Ответить» (NF-21.1).
  it('puts the lone add button before «Reply» in the header', () => {
    render(
      <Comment
        {...base}
        {...ru}
        onReply={() => {}}
        reactions={<button type="button">+</button>}
        reactionsInActions
      >
        Текст
      </Comment>,
    );

    const header = screen.getByRole('article').querySelector(`.${commentClassNames.actions}`);
    expect(
      within(header as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['+', 'Ответить']);
  });

  // NF-21.3: на узкой — действия строкой под текстом и реакциями, шапка без них.
  it('moves the actions under the text and the reactions when narrow', () => {
    render(
      <Comment
        {...base}
        {...ru}
        layout="narrow"
        onReply={() => {}}
        onDelete={() => {}}
        reactions={<button type="button">+</button>}
        reactionsInActions
      >
        Текст
      </Comment>,
    );

    const article = screen.getByRole('article');
    expect(article.querySelector(`.${commentClassNames.actions}`)).toBeNull();
    const row = article.querySelector(`.${commentClassNames.actionsRow}`) as HTMLElement;
    expect(row.previousElementSibling).toHaveClass(commentClassNames.body);
    expect(
      within(row)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['+', 'Ответить', 'Удалить']);
  });

  it('follows the width with layout="auto"', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === '(max-width: 767px)',
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    );
    render(
      <Comment {...base} {...ru} onReply={() => {}}>
        Текст
      </Comment>,
    );

    expect(
      screen.getByRole('article').querySelector(`.${commentClassNames.actionsRow}`),
    ).not.toBeNull();
    vi.unstubAllGlobals();
  });

  it('has no actions row on a narrow comment without actions (archive)', () => {
    render(
      <Comment {...base} layout="narrow" reactions={<div data-testid="rx" />}>
        Текст
      </Comment>,
    );

    expect(
      screen.getByRole('article').querySelector(`.${commentClassNames.actionsRow}`),
    ).toBeNull();
    expect(screen.getByTestId('rx')).toBeTruthy();
  });
});
