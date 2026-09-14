import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { actionSheetClassNames } from '../../../core/ActionSheet';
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
