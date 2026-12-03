import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commentReactionsClassNames, hasCommentReactionChips } from '../../../core';
import { Comment } from '../../Comment';
import { CommentReactions } from '../CommentReactions';
import type { CommentReactionSummary } from '../model/types';

const reactions: CommentReactionSummary[] = [
  {
    code: 'thumbs_up',
    count: 5,
    reactedByMe: true,
    people: ['Д. Соколова', 'К. Кузнецова', 'М. Орлов', 'Е. Васильева', 'П. Никитин'],
  },
  { code: 'tada', count: 2, reactedByMe: false, people: ['М. Орлов', 'Бывший участник'] },
  { code: 'rocket', count: 1, reactedByMe: false, people: ['Д. Соколова'] },
];

const ru = {
  group: 'Реакции',
  add: 'Добавить реакцию',
  reactions: { thumbs_up: 'Нравится', tada: 'Ура', rocket: 'Поехали', check: 'Готово' },
  more: (count: number) => `Показать ещё ${count} реакций`,
  chip: (label: string, count: number, mine: boolean) =>
    `${label}: ${count}${mine ? ', вы среди них' : ''}`,
};

describe('CommentReactions (react)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // NF-22: чипы «эмодзи · число» по порядку сервера, своя нажата.
  it('draws the chips in the server order with the own one pressed', () => {
    render(<CommentReactions reactions={reactions} labels={ru} onToggle={() => {}} />);

    const group = screen.getByRole('group', { name: 'Реакции' });
    const chips = within(group).getAllByRole('button', { pressed: undefined });
    expect(chips.map((chip) => chip.getAttribute('aria-label'))).toEqual([
      'Нравится: 5, вы среди них',
      'Ура: 2',
      'Поехали: 1',
      'Добавить реакцию',
    ]);
    expect(chips[0]).toHaveAttribute('aria-pressed', 'true');
    expect(chips[0]).toHaveClass(commentReactionsClassNames.chipPressed);
    expect(chips[1]).toHaveAttribute('aria-pressed', 'false');
    expect(chips[0]).toHaveTextContent('👍5');
  });

  it('skips unknown codes and empty counts', () => {
    render(
      <CommentReactions
        reactions={[
          { code: 'smiley', count: 3, reactedByMe: false },
          { code: 'eyes', count: 0, reactedByMe: false },
          { code: 'hourglass', count: 1, reactedByMe: false },
        ]}
        onToggle={() => {}}
      />,
    );

    const group = screen.getByRole('group', { name: 'Reactions' });
    expect(within(group).getAllByRole('button')).toHaveLength(2);
    expect(within(group).getByRole('button', { name: 'Waiting: 1' })).toBeTruthy();
  });

  // Щелчок по чипу ставит или снимает свою.
  it('toggles the own reaction by the chip', async () => {
    const onToggle = vi.fn();
    render(<CommentReactions reactions={reactions} labels={ru} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('button', { name: 'Нравится: 5, вы среди них' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ура: 2' }));
    expect(onToggle.mock.calls).toEqual([
      ['thumbs_up', false],
      ['tada', true],
    ]);
  });

  // NF-22.4: подсказка «кто» — два имени и «и ещё N».
  it('names who reacted in the tooltip', () => {
    render(
      <CommentReactions
        reactions={reactions}
        labels={{
          ...ru,
          who: (people, count) =>
            `${people.slice(0, 2).join(', ')}${count > 2 ? ` и ещё ${count - 2}` : ''}`,
        }}
        onToggle={() => {}}
      />,
    );

    const tips = screen.getAllByRole('tooltip', { hidden: true }).map((tip) => tip.textContent);
    expect(tips).toEqual([
      'Д. Соколова, К. Кузнецова и ещё 3',
      'М. Орлов, Бывший участник',
      'Д. Соколова',
    ]);
  });

  it('uses the English defaults', () => {
    render(<CommentReactions reactions={reactions} onToggle={() => {}} />);

    expect(screen.getByRole('button', { name: 'Like: 5, including you' })).toBeTruthy();
    expect(screen.getAllByRole('tooltip', { hidden: true }).map((tip) => tip.textContent)[0]).toBe(
      'Д. Соколова, К. Кузнецова and 3 more',
    );
  });

  // NF-21.14: архив — чипы неактивны, кнопки нет.
  it('is read-only without onToggle', async () => {
    render(<CommentReactions reactions={reactions} labels={ru} />);

    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    expect(chip).toHaveClass(commentReactionsClassNames.chipDisabled);
    expect(screen.queryByRole('button', { name: 'Добавить реакцию' })).toBeNull();
  });

  it('draws nothing read-only without reactions', () => {
    const { container } = render(<CommentReactions reactions={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  // Реакций нет — одна кнопка без ряда (её место — строка действий).
  it('draws a lone bare add button without reactions', () => {
    render(<CommentReactions reactions={[]} labels={ru} onToggle={() => {}} data-x="1" />);

    expect(screen.queryByRole('group')).toBeNull();
    const add = screen.getByRole('button', { name: 'Добавить реакцию' });
    expect(add).toHaveClass(commentReactionsClassNames.addBare);
    expect(add).toHaveAttribute('data-x', '1');
  });

  // NF-22.1: меню — 18 клеток сеткой, ряды — смысловые группы, своя нажата.
  it('opens the menu of eighteen reactions in the order of the frame', async () => {
    render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        presentation="panel"
        onToggle={() => {}}
      />,
    );

    const add = screen.getByRole('button', { name: 'Добавить реакцию' });
    await userEvent.click(add);
    expect(add).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: 'Добавить реакцию' });
    const cells = within(menu).getAllByRole('menuitemcheckbox');
    expect(cells.map((cell) => cell.textContent).join('')).toBe(
      '👍👎👌💯✅❌❤️🙏👏🎉🔥🚀😄😮😢🤔👀⏳',
    );
    expect(cells[0]).toHaveAttribute('aria-checked', 'true');
    expect(cells[0]).toHaveAttribute('title', 'Нравится');
    expect(cells[1]).toHaveAttribute('aria-checked', 'false');
    expect(cells[1]).toHaveAccessibleName('Dislike');
    expect(document.activeElement).toBe(cells[0]);
  });

  // Стрелки ходят по сетке: → по строке, ↓ на ряд ниже, ↑ у края — на месте.
  it('walks the grid with the arrows', async () => {
    render(<CommentReactions reactions={[]} presentation="panel" onToggle={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
    const cells = screen.getAllByRole('menuitemcheckbox');
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(cells[1]);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(cells[7]);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(document.activeElement).toBe(cells[13]);
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(cells[7]);
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(cells[17]);
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(cells[0]);
    expect(cells.filter((cell) => cell.tabIndex === 0)).toEqual([cells[0]]);
  });

  // Выбор ставит или снимает и закрывает меню.
  it('picks a reaction and closes the menu', async () => {
    const onToggle = vi.fn();
    render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        presentation="panel"
        onToggle={onToggle}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Готово' }));
    expect(onToggle).toHaveBeenCalledWith('check', true);
    expect(screen.queryByRole('menu')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Нравится' }));
    expect(onToggle).toHaveBeenLastCalledWith('thumbs_up', false);
  });

  // NF-22.3, NF-22.12: лист — первый ряд и «+12», раскрытый — все 18; «кто» под каждой.
  it('opens the sheet collapsed with «+12» and lists who reacted', async () => {
    render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        presentation="sheet"
        onToggle={() => {}}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    const menu = screen.getByRole('menu', { name: 'Добавить реакцию' });
    expect(within(menu).getAllByRole('menuitemcheckbox')).toHaveLength(6);
    expect(within(menu).getAllByRole('menuitemcheckbox')[0]).not.toHaveAttribute('title');
    const more = within(menu).getByRole('menuitem', { name: 'Показать ещё 12 реакций' });
    expect(more).toHaveTextContent('+12');

    const who = screen.getByRole('region', {
      name: 'Нравится, 5: Д. Соколова, К. Кузнецова, М. Орлов, Е. Васильева, П. Никитин',
    });
    expect(who).toBeTruthy();

    await userEvent.click(more);
    const cells = within(menu).getAllByRole('menuitemcheckbox');
    expect(cells).toHaveLength(18);
    expect(within(menu).queryByRole('menuitem')).toBeNull();
    expect(document.activeElement).toBe(cells[6]);

    // Лист каждый раз открывается свёрнутым.
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(screen.getAllByRole('menuitemcheckbox')).toHaveLength(6);
  });
});

// Ревью #147: свой щелчок убирает элемент с фокусом, а `Comment` переносит слот
// между шапкой и текстом — фокус возвращается на «Добавить реакцию».
describe('CommentReactions — фокус после своего щелчка', () => {
  afterEach(cleanup);

  const Live = ({
    initial,
    delay = false,
  }: {
    initial: CommentReactionSummary[];
    delay?: boolean;
  }) => {
    const [reactions, setReactions] = useState(initial);
    const apply = (code: string, reacted: boolean) => {
      const next = reacted
        ? [...reactions, { code, count: 1, reactedByMe: true }]
        : reactions.filter((item) => item.code !== code);
      if (delay) {
        setTimeout(() => setReactions(next), 0);
      } else {
        setReactions(next);
      }
    };
    return (
      <Comment
        author="Т. Алиев"
        time="вчера"
        onReply={() => {}}
        reactionsInActions={!hasCommentReactionChips(reactions)}
        reactions={
          <CommentReactions
            reactions={reactions}
            presentation="panel"
            onToggle={(code, reacted) => apply(code, reacted)}
          />
        }
      >
        Текст
      </Comment>
    );
  };

  it.each([false, true])(
    'снятая последняя реакция — фокус на кнопке без ряда (кеш через тик: %s)',
    async (delay) => {
      render(<Live initial={[{ code: 'eyes', count: 1, reactedByMe: true }]} delay={delay} />);

      screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
      await userEvent.keyboard('{Enter}');

      await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Add reaction'));
      expect(screen.queryByRole('group', { name: 'Reactions' })).toBeNull();
    },
  );

  it.each([false, true])(
    'первая реакция из меню — фокус на кнопке в конце ряда (кеш через тик: %s)',
    async (delay) => {
      render(<Live initial={[]} delay={delay} />);

      await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
      await userEvent.keyboard('{Enter}');

      const group = await screen.findByRole('group', { name: 'Reactions' });
      await waitFor(() =>
        expect(document.activeElement).toBe(
          within(group).getByRole('button', { name: 'Add reaction' }),
        ),
      );
    },
  );

  // Фокус встал внутри комментария не на реакции (поле правки, «Изменить») —
  // запрос снят и не перебивает чужой возврат фокуса.
  it('фокус на другом органе комментария снимает запрос', async () => {
    render(
      <Live
        initial={[
          { code: 'eyes', count: 1, reactedByMe: true },
          { code: 'tada', count: 1, reactedByMe: false },
        ]}
        delay
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Looking: 1, including you' }));
    screen.getByRole('button', { name: 'Reply' }).focus();
    (document.activeElement as HTMLElement).blur();

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Looking: 1, including you' })).toBeNull(),
    );
    expect(document.activeElement).toBe(document.body);
  });

  it('фокус, ушедший из комментария, не возвращается', async () => {
    render(
      <>
        <Live initial={[{ code: 'eyes', count: 1, reactedByMe: true }]} delay />
        <button type="button">снаружи</button>
      </>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Looking: 1, including you' }));
    screen.getByRole('button', { name: 'снаружи' }).focus();

    await waitFor(() => expect(screen.queryByRole('group', { name: 'Reactions' })).toBeNull());
    expect(document.activeElement).toHaveTextContent('снаружи');
  });
});
