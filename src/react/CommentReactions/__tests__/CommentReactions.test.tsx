import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buttonClassNames,
  commentReactionsClassNames,
  hasCommentReactionChips,
} from '../../../core';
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
    onHold,
    addAppearance,
  }: {
    initial: CommentReactionSummary[];
    delay?: boolean;
    /** Кеш не придёт сам: тест получает «отпускание» и отпускает его, когда решит. */
    onHold?: (release: () => void) => void;
    addAppearance?: 'bare' | 'button';
  }) => {
    const [reactions, setReactions] = useState(initial);
    const apply = (code: string, reacted: boolean) => {
      const next = reacted
        ? [...reactions, { code, count: 1, reactedByMe: true }]
        : reactions.filter((item) => item.code !== code);
      if (onHold) {
        onHold(() => setReactions(next));
      } else if (delay) {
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
            addAppearance={addAppearance}
            onToggle={(code, reacted) => apply(code, reacted)}
          />
        }
      >
        Текст
      </Comment>
    );
  };

  const VIEWS: ['bare' | 'button', boolean][] = [
    ['bare', false],
    ['bare', true],
    ['button', false],
    ['button', true],
  ];

  it.each(VIEWS)(
    'снятая последняя реакция — фокус на кнопке без ряда (вид %s, кеш через тик: %s)',
    async (appearance, delay) => {
      render(
        <Live
          initial={[{ code: 'eyes', count: 1, reactedByMe: true }]}
          delay={delay}
          addAppearance={appearance}
        />,
      );

      screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
      await userEvent.keyboard('{Enter}');

      await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Add reaction'));
      expect(screen.queryByRole('group', { name: 'Reactions' })).toBeNull();
    },
  );

  it.each(VIEWS)(
    'первая реакция из меню — фокус на кнопке в конце ряда (вид %s, кеш через тик: %s)',
    async (appearance, delay) => {
      render(<Live initial={[]} delay={delay} addAppearance={appearance} />);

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

  // AMBT-703, AMBT-704: кеш потребителя и перерисовка на медленном устройстве идут
  // дольше секунды (в dev-Storybook под нагрузкой — 1,3–1,8 с, на dev-стенде со свопом —
  // 3–7 с); jsdom такого не показывает. Время подменено, а не ожидание: тест не ждёт.
  describe('перерисовка дольше секунды', () => {
    const T0 = 1_800_000_000_000;

    const pickFirstFromMenu = async (now: { value: number }) => {
      vi.spyOn(Date, 'now').mockImplementation(() => now.value);
      await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
      await userEvent.keyboard('{Enter}');
    };

    const setup = (appearance: 'bare' | 'button') => {
      const hold = { release: () => {} };
      const now = { value: T0 };
      render(
        <Live
          initial={[]}
          addAppearance={appearance}
          onHold={(release) => {
            hold.release = release;
          }}
        />,
      );
      return { hold, now };
    };

    afterEach(() => vi.restoreAllMocks());

    it.each(['bare', 'button'] as const)(
      'кеш пришёл через 5 с — фокус на кнопке в конце ряда (вид %s)',
      async (appearance) => {
        const { hold, now } = setup(appearance);
        await pickFirstFromMenu(now);

        now.value += 5000;
        act(() => hold.release());

        const group = await screen.findByRole('group', { name: 'Reactions' });
        expect(document.activeElement).toBe(
          within(group).getByRole('button', { name: 'Add reaction' }),
        );
      },
    );

    it('снятая последняя реакция, кеш через 5 с — фокус на кнопке без ряда', async () => {
      const hold = { release: () => {} };
      const now = { value: T0 };
      vi.spyOn(Date, 'now').mockImplementation(() => now.value);
      render(
        <Live
          initial={[{ code: 'eyes', count: 1, reactedByMe: true }]}
          onHold={(release) => {
            hold.release = release;
          }}
        />,
      );

      screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
      await userEvent.keyboard('{Enter}');
      now.value += 5000;
      act(() => hold.release());

      await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Add reaction'));
      expect(screen.queryByRole('group', { name: 'Reactions' })).toBeNull();
    });

    it('запрос не вечен: кеш через минуту фокус не возвращает', async () => {
      const { hold, now } = setup('bare');
      await pickFirstFromMenu(now);

      now.value += 60_000;
      act(() => hold.release());

      await screen.findByRole('group', { name: 'Reactions' });
      expect(document.activeElement).toBe(document.body);
    });

    // Ревью m5 к kit#202: уход в чужой комментарий снимает запрос и тогда, когда цель — тоже
    // реакция (чип комментария B): «реакция» по узлу — не «своя область».
    it('фокус на чипе чужого комментария снимает запрос: кеш позже фокус не крадёт', async () => {
      const hold = { release: () => {} };
      const now = { value: T0 };
      vi.spyOn(Date, 'now').mockImplementation(() => now.value);
      render(
        <>
          <Live
            initial={[]}
            onHold={(release) => {
              hold.release = release;
            }}
          />
          <Live initial={[{ code: 'eyes', count: 1, reactedByMe: false }]} />
        </>,
      );

      // У комментария A реакций нет — одна кнопка (в B уже есть ряд, и его «Add reaction» — в группе).
      await userEvent.click(
        screen.getAllByRole('button', { name: 'Add reaction' }).at(0) as HTMLElement,
      );
      await userEvent.keyboard('{Enter}');
      // Чип комментария B: фокус встал на реакции, но не в области комментария A.
      screen.getByRole('button', { name: 'Looking: 1' }).focus();
      (document.activeElement as HTMLElement).blur();

      now.value += 5000;
      act(() => hold.release());

      await waitFor(() =>
        expect(screen.getAllByRole('group', { name: 'Reactions' })).toHaveLength(2),
      );
      expect(document.activeElement).toBe(document.body);
    });

    it('нажатие по тексту комментария снимает запрос: кеш позже фокус не крадёт', async () => {
      const { hold, now } = setup('bare');
      await pickFirstFromMenu(now);

      // Нажатие по тексту фокуса не ставит, но уводит его в body — и человек ушёл сам.
      fireEvent.pointerDown(screen.getByText('Текст'));
      now.value += 5000;
      act(() => hold.release());

      await screen.findByRole('group', { name: 'Reactions' });
      expect(document.activeElement).toBe(document.body);
    });
  });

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

// AMBT-497 (ADR-101, решение 6): чат отдаёт в выдаче три идентификатора, остальных
// кит просит по требованию (`onPeopleRequest`), пока потребитель грузит.
describe('CommentReactions — «кто» по требованию', () => {
  afterEach(cleanup);

  /** Семь реакций 👍, известны трое; 🎉 — двое из двух, все на месте. */
  const partial: CommentReactionSummary[] = [
    { code: 'thumbs_up', count: 7, reactedByMe: false, people: ['А', 'Б', 'В'] },
    { code: 'tada', count: 2, reactedByMe: false, people: ['Г', 'Д'] },
  ];
  const chipOf = (name: string) => screen.getByRole('button', { name });
  /** jsdom по-своему считает `:focus-visible`: ставим то, что в сценарии (клавиатура или касание). */
  const focusVisible = (value: boolean) => {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ':focus-visible' ? value : matches.call(this, selector);
    });
  };

  it('asks for the missing names when the pointer comes to a chip', async () => {
    const onPeopleRequest = vi.fn();
    render(<CommentReactions reactions={partial} labels={ru} onPeopleRequest={onPeopleRequest} />);

    await userEvent.hover(chipOf('Нравится: 7'));
    expect(onPeopleRequest).toHaveBeenCalledTimes(1);
    expect(onPeopleRequest).toHaveBeenCalledWith('thumbs_up', 'tooltip');
  });

  it('asks on keyboard focus too, and not for a chip that has all its names', async () => {
    const onPeopleRequest = vi.fn();
    focusVisible(true);
    render(<CommentReactions reactions={partial} labels={ru} onPeopleRequest={onPeopleRequest} />);

    await userEvent.hover(chipOf('Ура: 2'));
    act(() => chipOf('Ура: 2').focus());
    expect(onPeopleRequest).not.toHaveBeenCalled();

    act(() => chipOf('Нравится: 7').focus());
    expect(onPeopleRequest).toHaveBeenCalledWith('thumbs_up', 'tooltip');
  });

  it('does not ask on a touch, which has no tooltip', () => {
    const onPeopleRequest = vi.fn();
    render(<CommentReactions reactions={partial} labels={ru} onPeopleRequest={onPeopleRequest} />);

    fireEvent.pointerEnter(chipOf('Нравится: 7'), { pointerType: 'touch' });
    expect(onPeopleRequest).not.toHaveBeenCalled();
  });

  it('does not ask while the names are loading, and says so in the tooltip', async () => {
    const onPeopleRequest = vi.fn();
    render(
      <CommentReactions
        reactions={[{ code: 'thumbs_up', count: 7, reactedByMe: false, peopleLoading: true }]}
        labels={{ ...ru, loading: 'Загрузка…' }}
        onPeopleRequest={onPeopleRequest}
      />,
    );

    await userEvent.hover(chipOf('Нравится: 7'));
    expect(onPeopleRequest).not.toHaveBeenCalled();
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('Загрузка…');
  });

  it('keeps the same chip when the names arrive, so the focus stays', () => {
    const onPeopleRequest = vi.fn();
    focusVisible(true);
    const none: CommentReactionSummary[] = [{ code: 'thumbs_up', count: 3, reactedByMe: false }];
    const { rerender } = render(
      <CommentReactions reactions={none} labels={ru} onPeopleRequest={onPeopleRequest} />,
    );
    const chip = chipOf('Нравится: 3');
    act(() => chip.focus());
    expect(onPeopleRequest).toHaveBeenCalledTimes(1);

    rerender(
      <CommentReactions
        reactions={[
          {
            code: 'thumbs_up',
            count: 3,
            reactedByMe: false,
            people: ['А', 'Б', 'В'],
            peopleLoading: false,
          },
        ]}
        labels={ru}
        onPeopleRequest={onPeopleRequest}
      />,
    );
    expect(chipOf('Нравится: 3')).toBe(chip);
    expect(document.activeElement).toBe(chip);
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('А, Б');
  });

  it('draws no empty tooltip bubble before the first names come', () => {
    render(
      <CommentReactions
        reactions={[{ code: 'thumbs_up', count: 3, reactedByMe: false }]}
        labels={ru}
        onPeopleRequest={() => {}}
      />,
    );

    expect(screen.getByRole('tooltip', { hidden: true })).toBeEmptyDOMElement();
  });

  it('asks once per chip when the sheet opens and shows the loading in «кто»', async () => {
    const onPeopleRequest = vi.fn();
    render(
      <CommentReactions
        reactions={[
          { code: 'thumbs_up', count: 7, reactedByMe: false, people: ['А'], peopleLoading: true },
          { code: 'tada', count: 2, reactedByMe: false, people: ['Г'] },
          { code: 'rocket', count: 1, reactedByMe: false, people: ['Д'] },
        ]}
        labels={{ ...ru, loading: 'Загрузка…' }}
        presentation="sheet"
        onToggle={() => {}}
        onPeopleRequest={onPeopleRequest}
      />,
    );
    expect(onPeopleRequest).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    // 👍 уже грузится, 🚀 полон — просят только 🎉.
    expect(onPeopleRequest.mock.calls).toEqual([['tada', 'sheet']]);

    // В имени группы для скринридера — и «Загрузка…», не только в скрытом тексте.
    const loading = screen.getByRole('region', { name: /^Нравится, 7: А and 6 more, Загрузка…$/ });
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(loading).toHaveTextContent('А and 6 more Загрузка…');
  });

  it('asks again while the sheet is open: a new chip and a changed count', async () => {
    const onPeopleRequest = vi.fn();
    const tada: CommentReactionSummary = {
      code: 'tada',
      count: 7,
      reactedByMe: false,
      people: ['А', 'Б', 'В'],
    };
    const props = { labels: ru, presentation: 'sheet' as const, onToggle: () => {} };
    const { rerender } = render(
      <CommentReactions reactions={[tada]} onPeopleRequest={onPeopleRequest} {...props} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(onPeopleRequest.mock.calls).toEqual([['tada', 'sheet']]);

    // Ответ пришёл без имён (сбой): тот же чип с тем же числом повторно не просят.
    rerender(
      <CommentReactions
        reactions={[{ ...tada, peopleLoading: false }]}
        onPeopleRequest={onPeopleRequest}
        {...props}
      />,
    );
    expect(onPeopleRequest).toHaveBeenCalledTimes(1);

    // Появился новый чип, которому не хватает имён.
    rerender(
      <CommentReactions
        reactions={[tada, { code: 'rocket', count: 4, reactedByMe: false, people: ['Г'] }]}
        onPeopleRequest={onPeopleRequest}
        {...props}
      />,
    );
    expect(onPeopleRequest.mock.calls).toEqual([
      ['tada', 'sheet'],
      ['rocket', 'sheet'],
    ]);

    // Число изменилось — список устарел, просят снова.
    rerender(
      <CommentReactions
        reactions={[
          { ...tada, count: 8 },
          { code: 'rocket', count: 4, reactedByMe: false, people: ['Г'] },
        ]}
        onPeopleRequest={onPeopleRequest}
        {...props}
      />,
    );
    expect(onPeopleRequest.mock.calls).toEqual([
      ['tada', 'sheet'],
      ['rocket', 'sheet'],
      ['tada', 'sheet'],
    ]);
  });

  it('does not ask on a focus that a touch gave to the chip', () => {
    const onPeopleRequest = vi.fn();
    render(<CommentReactions reactions={partial} labels={ru} onPeopleRequest={onPeopleRequest} />);

    // Касание в Chrome на Android даёт кнопке фокус, но не `:focus-visible`.
    focusVisible(false);
    act(() => chipOf('Нравится: 7').focus());
    expect(onPeopleRequest).not.toHaveBeenCalled();
  });

  it('does not ask when a wide popover opens: there is no «кто» in it', async () => {
    const onPeopleRequest = vi.fn();
    render(
      <CommentReactions
        reactions={partial}
        labels={ru}
        presentation="panel"
        onToggle={() => {}}
        onPeopleRequest={onPeopleRequest}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(screen.getByRole('menu', { name: 'Добавить реакцию' })).toBeTruthy();
    expect(onPeopleRequest).not.toHaveBeenCalled();
  });

  it('asks again when the sheet is opened anew after a failed load', async () => {
    const onPeopleRequest = vi.fn();
    const props = { labels: ru, presentation: 'sheet' as const, onToggle: () => {} };
    const failed: CommentReactionSummary[] = [
      { code: 'tada', count: 7, reactedByMe: false, people: ['А'], peopleLoading: false },
    ];
    render(<CommentReactions reactions={failed} onPeopleRequest={onPeopleRequest} {...props} />);

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(onPeopleRequest).toHaveBeenCalledTimes(1);

    // Закрыли и открыли — это новый показ: чип с тем же числом просят снова.
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(onPeopleRequest).toHaveBeenCalledTimes(2);
  });

  it('keeps the old behaviour without a handler: no wrapper for a chip without names', () => {
    render(
      <CommentReactions
        reactions={[{ code: 'thumbs_up', count: 3, reactedByMe: false }]}
        labels={ru}
      />,
    );

    expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull();
  });
});

// CH-6.6.2 (ChatRxSheet who): «Читает» и архив не ставят реакции, но на 375 нажатие на
// чип открывает лист «кто» без сетки. Только по `whoOnTap`: трекер (NF-21.14) прежний.
describe('CommentReactions — лист «кто» у чипа только чтения', () => {
  afterEach(cleanup);

  const props = { labels: { ...ru, loading: 'Загрузка…' }, presentation: 'sheet' as const };

  it('opens the sheet with «кто» and without the grid by a tap on a chip', async () => {
    const onPeopleRequest = vi.fn();
    render(
      <CommentReactions
        reactions={[
          { code: 'thumbs_up', count: 7, reactedByMe: false, people: ['А', 'Б', 'В'] },
          { code: 'tada', count: 2, reactedByMe: false, people: ['Г', 'Д'] },
        ]}
        whoOnTap
        onPeopleRequest={onPeopleRequest}
        {...props}
      />,
    );

    const chip = screen.getByRole('button', { name: 'Нравится: 7' });
    expect(chip).not.toHaveAttribute('aria-disabled');
    expect(chip).toHaveAttribute('aria-haspopup', 'dialog');
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Добавить реакцию' })).toBeNull();

    await userEvent.click(chip);
    const dialog = screen.getByRole('dialog', { name: 'Реакции' });
    expect(within(dialog).queryByRole('menu')).toBeNull();
    expect(within(dialog).getAllByRole('region')).toHaveLength(2);
    expect(chip).toHaveAttribute('aria-expanded', 'true');
    // Имена просит лист, и тут тоже — только недостающим чипам (🎉 полон).
    expect(onPeopleRequest.mock.calls.filter(([, source]) => source === 'sheet')).toEqual([
      ['thumbs_up', 'sheet'],
    ]);

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chip).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not reopen by itself when the width goes wide and back', async () => {
    const view = (presentation: 'sheet' | 'panel') => (
      <CommentReactions reactions={reactions} whoOnTap {...props} presentation={presentation} />
    );
    const { rerender } = render(view('sheet'));
    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    await userEvent.click(chip);
    expect(screen.getByRole('dialog')).toBeTruthy();

    // Поворот телефона: за 768 листа нет, обратно — никто не нажимал.
    rerender(view('panel'));
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(view('sheet'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chip).toHaveAttribute('aria-expanded', 'false');
  });

  it('reports the sheet opening and every kind of closing', async () => {
    const onSheetOpenChange = vi.fn();
    const view = (presentation: 'sheet' | 'panel') => (
      <CommentReactions
        reactions={reactions}
        whoOnTap
        {...props}
        presentation={presentation}
        onSheetOpenChange={onSheetOpenChange}
      />
    );
    const { rerender, unmount } = render(view('sheet'));
    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(onSheetOpenChange).not.toHaveBeenCalled();

    await userEvent.click(chip);
    expect(onSheetOpenChange.mock.calls).toEqual([[true]]);
    await userEvent.keyboard('{Escape}');
    expect(onSheetOpenChange.mock.calls).toEqual([[true], [false]]);

    // Сброс по ширине — тоже закрытие, и фокус возвращается на чип.
    await userEvent.click(chip);
    rerender(view('panel'));
    expect(onSheetOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
    expect(document.activeElement).toBe(chip);
    rerender(view('sheet'));
    expect(onSheetOpenChange).toHaveBeenCalledTimes(4);

    // Размонтирование с открытым листом.
    await userEvent.click(chip);
    unmount();
    expect(onSheetOpenChange.mock.calls.slice(4)).toEqual([[true], [false]]);
  });

  it('reports the menu sheet too and stays silent in the wide panel', async () => {
    const onSheetOpenChange = vi.fn();
    const { unmount } = render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        presentation="sheet"
        onToggle={() => {}}
        onSheetOpenChange={onSheetOpenChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Нравится' }));
    expect(onSheetOpenChange.mock.calls).toEqual([[true], [false]]);
    unmount();

    const wide = vi.fn();
    render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        presentation="panel"
        onToggle={() => {}}
        onSheetOpenChange={wide}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    expect(wide).not.toHaveBeenCalled();
  });

  it('is a dialog button, not a toggle: no aria-pressed, the own one is in the name', () => {
    render(<CommentReactions reactions={reactions} whoOnTap {...props} />);

    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(chip).not.toHaveAttribute('aria-pressed');
    expect(chip).toHaveClass(commentReactionsClassNames.chipPressed);
  });

  it('names the dialog by its own label, else by the row label, else in English', async () => {
    const open = async () =>
      userEvent.click(screen.getByRole('button', { name: 'Нравится: 5, вы среди них' }));
    const { unmount } = render(
      <CommentReactions
        reactions={reactions}
        whoOnTap
        {...props}
        labels={{ ...props.labels, whoDialog: 'Реакции на сообщение' }}
      />,
    );
    await open();
    expect(screen.getByRole('dialog', { name: 'Реакции на сообщение' })).toBeTruthy();
    unmount();

    // Без своей подписи — имя ряда потребителя («Реакции»).
    const second = render(<CommentReactions reactions={reactions} whoOnTap {...props} />);
    await open();
    expect(screen.getByRole('dialog', { name: 'Реакции' })).toBeTruthy();
    second.unmount();

    render(
      <CommentReactions
        reactions={[{ code: 'thumbs_up', count: 1, reactedByMe: false }]}
        whoOnTap
        presentation="sheet"
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Like: 1' }));
    expect(screen.getByRole('dialog', { name: 'Reactions to the message' })).toBeTruthy();
  });

  it('keeps the chips inert without the flag, as in an archived task', async () => {
    render(<CommentReactions reactions={reactions} {...props} />);

    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    expect(chip).not.toHaveAttribute('aria-haspopup');
    await userEvent.click(chip);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('stays inert on a wide screen: there the tooltip names who reacted', async () => {
    render(<CommentReactions reactions={reactions} whoOnTap {...props} presentation="panel" />);

    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(chip);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not change a chip that toggles: «кто» stays under the menu grid', async () => {
    const onToggle = vi.fn();
    render(<CommentReactions reactions={reactions} whoOnTap onToggle={onToggle} {...props} />);

    const chip = screen.getByRole('button', { name: 'Нравится: 5, вы среди них' });
    expect(chip).not.toHaveAttribute('aria-haspopup');
    await userEvent.click(chip);
    expect(onToggle).toHaveBeenCalledWith('thumbs_up', false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

// AMBT-700, CH-6.4.1: кнопка реакции чата — квадрат кита, как кнопки треда и «⋯».
describe('CommentReactions — addAppearance="button"', () => {
  afterEach(cleanup);

  it('keeps the bare add button by default', () => {
    render(<CommentReactions reactions={[]} labels={ru} onToggle={() => {}} />);

    const add = screen.getByRole('button', { name: 'Добавить реакцию' });
    expect(add).toHaveClass(commentReactionsClassNames.addBare);
    expect(add).not.toHaveClass(buttonClassNames.root);
  });

  it('draws a kit icon-only secondary small Button without reactions', () => {
    render(
      <CommentReactions
        reactions={[]}
        labels={ru}
        addAppearance="button"
        onToggle={() => {}}
        data-x="1"
        className="mine"
      />,
    );

    expect(screen.queryByRole('group')).toBeNull();
    const add = screen.getByRole('button', { name: 'Добавить реакцию' });
    expect(add).toHaveClass(
      buttonClassNames.root,
      buttonClassNames.secondary,
      buttonClassNames.small,
      buttonClassNames.iconOnly,
      buttonClassNames.iconSize15,
      'mine',
    );
    expect(add).not.toHaveClass(commentReactionsClassNames.addBare);
    expect(add).not.toHaveClass(commentReactionsClassNames.add);
    expect(add).toHaveAttribute('data-x', '1');
    expect(add).toHaveAttribute('type', 'button');
    expect(add).toHaveAttribute('aria-haspopup', 'menu');
    expect(add).toHaveAttribute('aria-expanded', 'false');
    expect(add.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('opens the same menu under the button and reports expanded', async () => {
    render(
      <CommentReactions
        reactions={[]}
        labels={ru}
        addAppearance="button"
        presentation="panel"
        onToggle={() => {}}
      />,
    );

    const add = screen.getByRole('button', { name: 'Добавить реакцию' });
    await userEvent.click(add);
    expect(add).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu', { name: 'Добавить реакцию' });
    expect(within(menu).getAllByRole('menuitemcheckbox')).toHaveLength(18);

    await userEvent.keyboard('{Escape}');
    expect(add).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(add);
  });

  it('opens the sheet on a narrow screen', async () => {
    render(
      <CommentReactions
        reactions={[]}
        labels={ru}
        addAppearance="button"
        presentation="sheet"
        onToggle={() => {}}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    const menu = screen.getByRole('menu', { name: 'Добавить реакцию' });
    expect(within(menu).getAllByRole('menuitemcheckbox')).toHaveLength(6);
  });

  it('picks a reaction by the button', async () => {
    const onToggle = vi.fn();
    render(
      <CommentReactions
        reactions={[]}
        labels={ru}
        addAppearance="button"
        presentation="panel"
        onToggle={onToggle}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Добавить реакцию' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Нравится' }));
    expect(onToggle).toHaveBeenCalledWith('thumbs_up', true);
  });

  it('draws nothing read-only, as before', () => {
    const { container } = render(
      <CommentReactions reactions={[]} labels={ru} addAppearance="button" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the round add button at the end of the chip row', () => {
    render(
      <CommentReactions
        reactions={reactions}
        labels={ru}
        addAppearance="button"
        onToggle={() => {}}
      />,
    );

    const add = within(screen.getByRole('group')).getByRole('button', {
      name: 'Добавить реакцию',
    });
    expect(add).toHaveClass(commentReactionsClassNames.add);
    expect(add).not.toHaveClass(buttonClassNames.root);
  });

  it('returns the focus to the button when the last reaction is gone', async () => {
    const Live = () => {
      const [list, setList] = useState<CommentReactionSummary[]>([
        { code: 'eyes', count: 1, reactedByMe: true },
      ]);
      return (
        <CommentReactions
          reactions={list}
          addAppearance="button"
          presentation="panel"
          onToggle={(code, reacted) =>
            setList((items) => (reacted ? [...items, { code, count: 1, reactedByMe: true }] : []))
          }
        />
      );
    };
    render(<Live />);

    screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
    await userEvent.keyboard('{Enter}');

    const add = await screen.findByRole('button', { name: 'Add reaction' });
    expect(add).toHaveClass(buttonClassNames.root);
    await waitFor(() => expect(document.activeElement).toBe(add));
  });
});

// AMBT-700: чат рисует кнопку в панели пузыря, а ряд чипов — после пузыря, в другом родителе.
describe('CommentReactions — область возврата фокуса', () => {
  afterEach(cleanup);

  const Bubble = ({
    buttonScope = false,
    rowScope = false,
    initial = [],
  }: {
    buttonScope?: boolean;
    rowScope?: boolean;
    initial?: CommentReactionSummary[];
  }) => {
    const scopeRef = useRef<HTMLDivElement>(null);
    const [list, setList] = useState<CommentReactionSummary[]>(initial);
    // Тик между щелчком и кешем потребителя, как у чата (TanStack).
    const apply = (code: string, reacted: boolean) =>
      setTimeout(
        () =>
          setList((items) => (reacted ? [...items, { code, count: 1, reactedByMe: true }] : [])),
        0,
      );
    return (
      <div ref={scopeRef} data-testid="scope">
        <div data-testid="panel">
          {list.length === 0 ? (
            <CommentReactions
              reactions={list}
              addAppearance="button"
              presentation="panel"
              refocusScopeRef={buttonScope ? scopeRef : undefined}
              onToggle={apply}
            />
          ) : null}
        </div>
        <div data-testid="under">
          {list.length > 0 ? (
            <CommentReactions
              reactions={list}
              presentation="panel"
              refocusScopeRef={rowScope ? scopeRef : undefined}
              onToggle={apply}
            />
          ) : null}
        </div>
      </div>
    );
  };

  it('returns the focus to the row that stands in another parent than the button', async () => {
    render(<Bubble buttonScope />);

    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
    await userEvent.keyboard('{Enter}');

    const group = await screen.findByRole('group', { name: 'Reactions' });
    expect(within(screen.getByTestId('under')).getByRole('group')).toBe(group);
    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(group).getByRole('button', { name: 'Add reaction' }),
      ),
    );
  });

  it('keeps the old area without the prop: the row in another parent is not found', async () => {
    render(<Bubble />);

    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
    await userEvent.keyboard('{Enter}');

    await screen.findByRole('group', { name: 'Reactions' });
    await waitFor(() => expect(document.activeElement).toBe(document.body));
  });

  // Обратный путь: щёлкнули в ряду — запрос ставит ряд, и область нужна ему тоже.
  it('returns the focus to the button when the last reaction is removed in the row', async () => {
    render(
      <Bubble buttonScope rowScope initial={[{ code: 'eyes', count: 1, reactedByMe: true }]} />,
    );

    screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
    await userEvent.keyboard('{Enter}');

    const add = await screen.findByRole('button', { name: 'Add reaction' });
    expect(within(screen.getByTestId('panel')).getByRole('button')).toBe(add);
    await waitFor(() => expect(document.activeElement).toBe(add));
  });

  it('needs the scope on the row too: the instance that was clicked sets the request', async () => {
    render(<Bubble buttonScope initial={[{ code: 'eyes', count: 1, reactedByMe: true }]} />);

    screen.getByRole('button', { name: 'Looking: 1, including you' }).focus();
    await userEvent.keyboard('{Enter}');

    await screen.findByRole('button', { name: 'Add reaction' });
    await waitFor(() => expect(document.activeElement).toBe(document.body));
  });
});
