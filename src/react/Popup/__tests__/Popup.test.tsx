import { ArrowIcon, EditIcon } from '@ambt-app/icons/react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { popupClassNames } from '../../../core/Popup';
import { selectionClassNames } from '../../../core/shared/selection';
import { Popup } from '../Popup';
import { PopupItem } from '../PopupItem';

describe('Popup', () => {
  it('renders a menu with its items', () => {
    render(
      <Popup>
        <PopupItem>Rename</PopupItem>
        <PopupItem>Archive</PopupItem>
      </Popup>,
    );

    expect(screen.getByRole('menu')).toHaveClass(popupClassNames.root);
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
  });

  // Полная строка, а не toHaveClass: та прошла бы и при `board-menu ambt-popup`,
  // и при задвоенном классе — то есть ровно при тех поломках, что здесь ловятся.
  it('merges the consumer className onto the root, keeping it last', () => {
    render(<Popup className="board-menu" />);

    expect(screen.getByRole('menu').getAttribute('class')).toBe(
      `${popupClassNames.root} board-menu`,
    );
  });
});

describe('PopupItem', () => {
  it('defaults to a normal-toned button', () => {
    render(<PopupItem>Rename</PopupItem>);

    const item = screen.getByRole('menuitem');

    expect(item).toHaveClass(popupClassNames.item, popupClassNames.itemNormal);
    expect(item).toHaveAttribute('type', 'button');
    expect(item).not.toBeDisabled();
    // Ни одного слота не передали — в разметке должна остаться только подпись,
    // иначе пустые span-ы съедают gap 8 и пункт разъезжается.
    expect([...item.children].map((child) => child.className)).toEqual([popupClassNames.itemLabel]);
  });

  it('renders icon, dot, counter, key and trailing in the layout order', () => {
    render(
      <PopupItem
        icon={<EditIcon aria-hidden />}
        dot
        counter={12}
        keyLabel="DEV"
        trailing={<ArrowIcon aria-hidden />}
      >
        Move to
      </PopupItem>,
    );

    const item = screen.getByRole('menuitem');

    expect([...item.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemDot,
      popupClassNames.itemLabel,
      popupClassNames.itemCounter,
      popupClassNames.itemKey,
      popupClassNames.itemTrailing,
    ]);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('DEV')).toBeInTheDocument();
  });

  // Ось списка выбора (K-07, K-17): колонка точки — первой, левее иконки; у
  // каждого пункта списка, точка — у выбранного. Роль остаётся `menuitem`.
  it('puts the selection column first and the dot only into the selected item', () => {
    render(
      <>
        <PopupItem selected icon={<EditIcon aria-hidden />}>
          Epic
        </PopupItem>
        <PopupItem selected={false}>Story</PopupItem>
      </>,
    );

    const picked = screen.getByRole('menuitem', { name: 'Epic' });
    const idle = screen.getByRole('menuitem', { name: 'Story' });
    const pickedSlot = picked.firstElementChild as HTMLElement;
    const idleSlot = idle.firstElementChild as HTMLElement;

    expect([...picked.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      popupClassNames.itemIcon,
      popupClassNames.itemLabel,
    ]);
    expect(picked).toHaveClass(popupClassNames.itemSelected);
    expect(pickedSlot).toHaveAttribute('aria-hidden', 'true');
    expect(pickedSlot.firstElementChild).toHaveClass(selectionClassNames.dot);
    expect(idle).not.toHaveClass(popupClassNames.itemSelected);
    expect(idleSlot).toHaveClass(selectionClassNames.slot);
    expect(idleSlot).toBeEmptyDOMElement();
    expect(picked).toHaveAccessibleName('Epic');
  });

  // Без оси пункт не меняется: тот же набор детей, что и до 1.14.
  it('leaves an item without selected unchanged', () => {
    render(<PopupItem icon={<EditIcon aria-hidden />}>Rename</PopupItem>);

    const item = screen.getByRole('menuitem');

    expect([...item.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemLabel,
    ]);
    expect(item.getAttribute('class')).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal}`,
    );
  });

  // Подсказка второй строкой: подпись и подсказка — одна колонка на месте подписи,
  // иконка, счётчик, ключ и стрелка остаются в строке пункта.
  it('renders the hint as a second line in one column with the label', () => {
    render(
      <PopupItem
        icon={<EditIcon aria-hidden />}
        counter={0}
        keyLabel="ARC"
        trailing={<ArrowIcon aria-hidden />}
        hint="В доске нет колонок — задачу принять некуда"
      >
        ARC · Архив
      </PopupItem>,
    );

    const item = screen.getByRole('menuitem');
    const text = item.querySelector(`.${popupClassNames.itemText}`) as HTMLElement;

    expect([...item.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemText,
      popupClassNames.itemCounter,
      popupClassNames.itemKey,
      popupClassNames.itemTrailing,
    ]);
    expect([...text.children].map((child) => child.className)).toEqual([
      popupClassNames.itemLabel,
      popupClassNames.itemHint,
    ]);
    expect(text.children[1]).toHaveTextContent('В доске нет колонок — задачу принять некуда');
  });

  // Имя пункта — подпись, подсказка — его описание: скринридер не читает её дважды.
  it('describes the item by its hint through a stable id', () => {
    const { rerender } = render(
      <PopupItem hint="В доске нет колонок — задачу принять некуда">ARC · Архив</PopupItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'ARC · Архив' });
    const hint = item.querySelector(`.${popupClassNames.itemHint}`) as HTMLElement;
    const id = hint.id;

    expect(id).not.toBe('');
    expect(item).toHaveAttribute('aria-describedby', id);
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');

    rerender(<PopupItem hint="Доска в архиве">ARC · Архив</PopupItem>);

    expect(screen.getByRole('menuitem')).toHaveAttribute('aria-describedby', id);
    expect(screen.getByRole('menuitem')).toHaveAccessibleDescription('Доска в архиве');
  });

  it('keeps the description of the consumer next to the hint', () => {
    const { rerender } = render(
      <>
        <span id="board-note">Только чтение</span>
        <PopupItem aria-describedby="board-note" hint="В доске нет колонок">
          ARC · Архив
        </PopupItem>
      </>,
    );

    const hint = document.querySelector(`.${popupClassNames.itemHint}`) as HTMLElement;
    expect(screen.getByRole('menuitem')).toHaveAttribute(
      'aria-describedby',
      `board-note ${hint.id}`,
    );

    rerender(
      <>
        <span id="board-note">Только чтение</span>
        <PopupItem aria-describedby="board-note">ARC · Архив</PopupItem>
      </>,
    );

    expect(screen.getByRole('menuitem')).toHaveAttribute('aria-describedby', 'board-note');
  });

  // Без подсказки разметка прежняя: ни колонки, ни пустого узла, ни описания —
  // в том числе у `hint={cond && '…'}` при `false` и у пустой строки.
  it('keeps the markup without a hint', () => {
    const { rerender } = render(<PopupItem>ARC · Архив</PopupItem>);

    const expectPlainMarkup = () => {
      const item = screen.getByRole('menuitem');
      expect([...item.children].map((child) => child.className)).toEqual([
        popupClassNames.itemLabel,
      ]);
      expect(item).not.toHaveAttribute('aria-describedby');
    };

    expectPlainMarkup();
    rerender(<PopupItem hint={false}>ARC · Архив</PopupItem>);
    expectPlainMarkup();
    rerender(<PopupItem hint="">ARC · Архив</PopupItem>);
    expectPlainMarkup();
  });

  // Погашенный пункт меню в фокусе, и причина читается у него. Прозрачность .55
  // гасит детей пункта, кроме колонки с подсказкой, — подсказка не внутри подписи.
  it('describes a focusable disabled item by its hint outside the dimmed label', async () => {
    const user = userEvent.setup();
    render(
      <PopupItem disabled focusableWhenDisabled hint="В доске нет колонок — задачу принять некуда">
        ARC · Архив
      </PopupItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'ARC · Архив' });
    const hint = screen.getByText('В доске нет колонок — задачу принять некуда');

    expect(item).toHaveClass(popupClassNames.itemDisabled);
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(hint.closest(`.${popupClassNames.itemLabel}`)).toBeNull();
    expect(hint.parentElement).toHaveClass(popupClassNames.itemText);
    expect(hint.parentElement?.parentElement).toBe(item);

    await user.click(item);

    expect(item).toHaveFocus();
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');
  });

  it('keeps a zero counter visible', () => {
    render(<PopupItem counter={0}>Backlog</PopupItem>);

    expect(screen.getByText('0')).toHaveClass(popupClassNames.itemCounter);
  });

  it('applies the danger and muted tones', () => {
    const { rerender } = render(<PopupItem tone="danger">Archive</PopupItem>);

    expect(screen.getByRole('menuitem')).toHaveClass(popupClassNames.itemDanger);

    rerender(<PopupItem tone="muted">Copy link</PopupItem>);

    expect(screen.getByRole('menuitem')).toHaveClass(popupClassNames.itemMuted);
  });

  /** Пункт остаётся кнопкой формы, если потребитель этого просит: `type` не зашит. */
  it('lets the consumer override the button type', () => {
    render(<PopupItem type="submit">Save</PopupItem>);

    expect(screen.getByRole('menuitem')).toHaveAttribute('type', 'submit');
  });

  it('disables the button and swallows the click', () => {
    const onClick = vi.fn();
    render(
      <PopupItem tone="danger" disabled onClick={onClick}>
        Archive
      </PopupItem>,
    );

    const item = screen.getByRole('menuitem');
    fireEvent.click(item);

    expect(item).toBeDisabled();
    expect(item).not.toHaveAttribute('aria-disabled');
    expect(item).toHaveClass(popupClassNames.itemDisabled);
    expect(onClick).not.toHaveBeenCalled();
  });

  // Пункт меню с клавиатурой (решение владельца 14.09, WAI-ARIA APG): фокус
  // принимает, скринридер читает «недоступно», но ни щелчок, ни Enter, ни пробел
  // его не выбирают.
  it('keeps a disabled item focusable when asked but never activates it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <PopupItem tone="danger" disabled focusableWhenDisabled onClick={onClick}>
        Archive
      </PopupItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'Archive' });
    expect(item).not.toBeDisabled();
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveClass(popupClassNames.itemDisabled);

    await user.click(item);
    expect(item).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).not.toHaveBeenCalled();
  });

  // `preventDefault` гасит и действие по умолчанию: кнопка формы форму не шлёт.
  it('does not submit the form from a focusable disabled item', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const form = document.createElement('form');
    form.addEventListener('submit', onSubmit);
    document.body.append(form);
    render(
      <PopupItem type="submit" disabled focusableWhenDisabled>
        Save
      </PopupItem>,
      { container: form },
    );

    await user.click(screen.getByRole('menuitem', { name: 'Save' }));

    expect(onSubmit).not.toHaveBeenCalled();
    form.remove();
  });

  // Остальные случаи не меняются: включённый пункт выбирается как раньше.
  it('lets an enabled item that may stay focusable handle the click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <PopupItem focusableWhenDisabled onClick={onClick}>
        Rename
      </PopupItem>,
    );

    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('menuitem')).not.toHaveAttribute('aria-disabled');
  });

  it('merges the consumer className onto the item, keeping it last', () => {
    render(<PopupItem className="wide-item">Rename</PopupItem>);

    expect(screen.getByRole('menuitem').getAttribute('class')).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal} wide-item`,
    );
  });
});
