import { ArrowIcon, EditIcon } from '@ambt-app/icons/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { popupClassNames } from '../../../core/Popup';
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
    // иначе пустые span-ы съедают gap 10 и пункт разъезжается.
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
    expect(item).toHaveClass(popupClassNames.itemDisabled);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('merges the consumer className onto the item, keeping it last', () => {
    render(<PopupItem className="wide-item">Rename</PopupItem>);

    expect(screen.getByRole('menuitem').getAttribute('class')).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal} wide-item`,
    );
  });
});
