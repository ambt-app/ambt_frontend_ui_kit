import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

  it('leaves the menu unlabelled without a title', () => {
    render(<ActionSheet />);

    expect(screen.getByRole('menu')).not.toHaveAttribute('aria-labelledby');
  });

  it('merges the consumer className onto the root', () => {
    render(<ActionSheet className="task-sheet" />);

    expect(screen.getByRole('menu')).toHaveClass('task-sheet');
  });
});

describe('ActionSheetItem', () => {
  it('renders a menuitem button', () => {
    render(<ActionSheetItem>В архив</ActionSheetItem>);

    const item = screen.getByRole('menuitem', { name: 'В архив' });

    expect(item).toHaveAttribute('type', 'button');
    expect(item).toHaveClass(actionSheetClassNames.item, actionSheetClassNames.itemNormal);
  });

  it('applies the danger tone', () => {
    render(<ActionSheetItem tone="danger">В архив</ActionSheetItem>);

    expect(screen.getByRole('menuitem')).toHaveClass(actionSheetClassNames.itemDanger);
  });

  it('disables the button and marks the root', () => {
    render(<ActionSheetItem disabled>В архив</ActionSheetItem>);

    const item = screen.getByRole('menuitem');

    expect(item).toBeDisabled();
    expect(item).toHaveClass(actionSheetClassNames.itemDisabled);
  });

  it('renders icon and trailing slots only when passed', () => {
    const { container, rerender } = render(<ActionSheetItem>В архив</ActionSheetItem>);

    expect(container.querySelector(`.${actionSheetClassNames.itemIcon}`)).toBeNull();
    expect(container.querySelector(`.${actionSheetClassNames.itemTrailing}`)).toBeNull();

    rerender(
      <ActionSheetItem
        icon={<span data-testid="icon" />}
        trailing={<span data-testid="trailing" />}
      >
        В архив
      </ActionSheetItem>,
    );

    expect(screen.getByTestId('icon').parentElement).toHaveClass(actionSheetClassNames.itemIcon);
    expect(screen.getByTestId('trailing').parentElement).toHaveClass(
      actionSheetClassNames.itemTrailing,
    );
  });

  it('merges the consumer className onto the root', () => {
    render(<ActionSheetItem className="archive-item">В архив</ActionSheetItem>);

    expect(screen.getByRole('menuitem')).toHaveClass('archive-item');
  });
});
