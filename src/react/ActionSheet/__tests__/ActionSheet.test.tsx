import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { actionSheetClassNames } from '../../../core/ActionSheet';
import { selectionClassNames } from '../../../core/shared/selection';
import { ActionSheet } from '../ActionSheet';
import { ActionSheetItem } from '../ActionSheetItem';

describe('ActionSheet', () => {
  it('renders a menu with the grabber handle', () => {
    const { container } = render(
      <ActionSheet>
        <ActionSheetItem>Перенести в колонку</ActionSheetItem>
      </ActionSheet>,
    );

    expect(screen.getByRole('menu')).toHaveClass(actionSheetClassNames.root);
    expect(container.querySelector(`.${actionSheetClassNames.handle}`)).not.toBeNull();
  });

  it('labels the menu by its title', () => {
    render(<ActionSheet title="DEV-14 · Починить импорт CSV" />);

    expect(screen.getByRole('menu')).toHaveAccessibleName('DEV-14 · Починить импорт CSV');
  });

  it('leaves the menu unlabelled when the title condition renders false', () => {
    // Тот же случай, что у icon пункта: `title={key && …}` даёт `false`, и лист
    // получил бы пустой заголовок с aria-labelledby на пустой узел.
    const { container } = render(<ActionSheet title={false} />);

    expect(container.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-labelledby');
  });

  it('leaves the menu unlabelled without a title', () => {
    render(<ActionSheet />);

    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-labelledby');
  });

  it('merges the consumer className onto the root', () => {
    render(<ActionSheet className="task-sheet" />);

    expect(screen.getByRole('menu')).toHaveClass(actionSheetClassNames.root, 'task-sheet');
  });
});

describe('ActionSheetItem', () => {
  it('renders a menuitem button', () => {
    render(<ActionSheetItem>В архив</ActionSheetItem>);

    const item = screen.getByRole('menuitem', { name: 'В архив' });

    expect(item).toHaveAttribute('type', 'button');
    expect(item).toHaveClass(actionSheetClassNames.item, actionSheetClassNames.itemNormal);
    expect(item).not.toBeDisabled();
  });

  it('keeps the native type overridable', () => {
    render(<ActionSheetItem type="submit">В архив</ActionSheetItem>);

    expect(screen.getByRole('menuitem')).toHaveAttribute('type', 'submit');
  });

  it('applies the danger tone', () => {
    render(<ActionSheetItem tone="danger">В архив</ActionSheetItem>);

    expect(screen.getByRole('menuitem')).toHaveClass(actionSheetClassNames.itemDanger);
  });

  it('disables the button, marks the root and swallows the click', () => {
    const onClick = vi.fn();
    render(
      <ActionSheetItem tone="danger" disabled onClick={onClick}>
        В архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem');
    fireEvent.click(item);

    expect(item).toBeDisabled();
    // Тон вытеснен, а не сложен с disabled — см. resolveActionSheetItemView.
    expect(item).toHaveClass(actionSheetClassNames.itemDisabled);
    expect(item).not.toHaveClass(actionSheetClassNames.itemDanger);
    expect(item).not.toHaveAttribute('aria-disabled');
    expect(onClick).not.toHaveBeenCalled();
  });

  // Лист меню с клавиатурой: погашенный пункт фокус принимает, но не выбирается.
  it('keeps a disabled item focusable when asked but never activates it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <ActionSheetItem disabled focusableWhenDisabled onClick={onClick}>
        В архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'В архив' });
    expect(item).not.toBeDisabled();
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveClass(actionSheetClassNames.itemDisabled);

    await user.click(item);
    expect(item).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders icon, label and trailing in the layout order', () => {
    render(
      <ActionSheetItem
        icon={<span data-testid="icon" />}
        trailing={<span data-testid="trailing" />}
      >
        В архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem');

    expect([...item.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemIcon,
      actionSheetClassNames.itemLabel,
      actionSheetClassNames.itemTrailing,
    ]);
    expect(screen.getByTestId('icon').parentElement).toHaveClass(actionSheetClassNames.itemIcon);
    expect(screen.getByTestId('trailing').parentElement).toHaveClass(
      actionSheetClassNames.itemTrailing,
    );
  });

  // Подсказка второй строкой: подпись и подсказка — одна колонка на месте подписи.
  it('renders the hint as a second line in one column with the label', () => {
    render(
      <ActionSheetItem
        icon={<span data-testid="icon" />}
        trailing={<span data-testid="trailing" />}
        hint="В доске нет колонок — задачу принять некуда"
      >
        ARC · Архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem');
    const text = item.querySelector(`.${actionSheetClassNames.itemText}`) as HTMLElement;

    expect([...item.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemIcon,
      actionSheetClassNames.itemText,
      actionSheetClassNames.itemTrailing,
    ]);
    expect([...text.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemLabel,
      actionSheetClassNames.itemHint,
    ]);
    expect(text.children[1]).toHaveTextContent('В доске нет колонок — задачу принять некуда');
    // Пункт с подсказкой растёт от высоты 56 (правило модификатора в styles.scss).
    expect(item).toHaveClass(actionSheetClassNames.itemWithHint);
  });

  // Имя пункта — подпись, подсказка — описание; описание потребителя остаётся.
  it('describes the item by its hint next to the description of the consumer', () => {
    const { rerender } = render(
      <ActionSheetItem hint="В доске нет колонок — задачу принять некуда">
        ARC · Архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'ARC · Архив' });
    const id = (item.querySelector(`.${actionSheetClassNames.itemHint}`) as HTMLElement).id;

    expect(id).not.toBe('');
    expect(item).toHaveAttribute('aria-describedby', id);
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');

    rerender(
      <ActionSheetItem aria-describedby="board-note" hint="В доске нет колонок">
        ARC · Архив
      </ActionSheetItem>,
    );

    expect(screen.getByRole('menuitem')).toHaveAttribute('aria-describedby', `board-note ${id}`);
  });

  it('keeps the markup without a hint', () => {
    const { rerender } = render(<ActionSheetItem>ARC · Архив</ActionSheetItem>);

    const expectPlainMarkup = () => {
      const item = screen.getByRole('menuitem');
      expect([...item.children].map((child) => child.className)).toEqual([
        actionSheetClassNames.itemLabel,
      ]);
      expect(item).not.toHaveClass(actionSheetClassNames.itemWithHint);
      expect(item).not.toHaveAttribute('aria-describedby');
    };

    expectPlainMarkup();
    rerender(<ActionSheetItem hint={false}>ARC · Архив</ActionSheetItem>);
    expectPlainMarkup();
    rerender(<ActionSheetItem aria-describedby="board-note">ARC · Архив</ActionSheetItem>);
    expect(screen.getByRole('menuitem')).toHaveAttribute('aria-describedby', 'board-note');
  });

  // Лист меню с клавиатурой: погашенный пункт в фокусе, причина читается у него,
  // и подсказка лежит не внутри подписи.
  it('describes a focusable disabled item by its hint outside the label', async () => {
    const user = userEvent.setup();
    render(
      <ActionSheetItem
        disabled
        focusableWhenDisabled
        hint="В доске нет колонок — задачу принять некуда"
      >
        ARC · Архив
      </ActionSheetItem>,
    );

    const item = screen.getByRole('menuitem', { name: 'ARC · Архив' });
    const hint = screen.getByText('В доске нет колонок — задачу принять некуда');

    expect(item).toHaveClass(actionSheetClassNames.itemDisabled);
    expect(hint.closest(`.${actionSheetClassNames.itemLabel}`)).toBeNull();
    expect(hint.parentElement).toHaveClass(actionSheetClassNames.itemText);

    await user.click(item);

    expect(item).toHaveFocus();
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');
  });

  // Ось списка выбора — как у `PopupItem`: колонка первой, точка у выбранного.
  it('puts the selection column first and the dot only into the selected item', () => {
    render(
      <>
        <ActionSheetItem selected>В работе</ActionSheetItem>
        <ActionSheetItem selected={false}>Готово</ActionSheetItem>
        <ActionSheetItem>Без оси</ActionSheetItem>
      </>,
    );

    const picked = screen.getByRole('menuitem', { name: 'В работе' });
    const idle = screen.getByRole('menuitem', { name: 'Готово' });
    const plain = screen.getByRole('menuitem', { name: 'Без оси' });

    expect([...picked.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      actionSheetClassNames.itemLabel,
    ]);
    expect(picked).toHaveClass(actionSheetClassNames.itemSelected);
    expect(picked.querySelector(`.${selectionClassNames.dot}`)).not.toBeNull();
    expect(idle).not.toHaveClass(actionSheetClassNames.itemSelected);
    expect(idle.querySelector(`.${selectionClassNames.slot}`)).toBeEmptyDOMElement();
    expect([...plain.children].map((child) => child.className)).toEqual([
      actionSheetClassNames.itemLabel,
    ]);
  });

  it('drops the icon and trailing slots when nothing is passed', () => {
    const { container } = render(<ActionSheetItem>В архив</ActionSheetItem>);

    expect(container.querySelector(`.${actionSheetClassNames.itemIcon}`)).toBeNull();
    expect(container.querySelector(`.${actionSheetClassNames.itemTrailing}`)).toBeNull();
    expect(container.querySelector(`.${actionSheetClassNames.itemLabel}`)).not.toBeNull();
  });

  it('drops the icon and trailing slots when the condition renders false', () => {
    // `icon={canEdit && <Icon />}` при `canEdit === false` — обычный React-приём:
    // проп равен `false`, и колонка 20px не должна резервироваться под пустоту.
    const { container } = render(
      <ActionSheetItem icon={false} trailing={false}>
        В архив
      </ActionSheetItem>,
    );

    expect(container.querySelector(`.${actionSheetClassNames.itemIcon}`)).toBeNull();
    expect(container.querySelector(`.${actionSheetClassNames.itemTrailing}`)).toBeNull();
  });

  it('merges the consumer className onto the root', () => {
    render(<ActionSheetItem className="archive-item">В архив</ActionSheetItem>);

    expect(screen.getByRole('menuitem')).toHaveClass(actionSheetClassNames.item, 'archive-item');
  });
});
