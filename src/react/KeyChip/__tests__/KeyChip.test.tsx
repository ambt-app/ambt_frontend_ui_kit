import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { keyChipClassNames } from '../../../core';
import { KeyChip } from '../KeyChip';

describe('KeyChip', () => {
  it('renders the key', () => {
    render(<KeyChip>DEV-14</KeyChip>);

    expect(screen.getByText('DEV-14')).toBeInTheDocument();
  });

  it('defaults to bordered 12px', () => {
    render(<KeyChip>DEV</KeyChip>);

    expect(screen.getByText('DEV')).toHaveClass(
      keyChipClassNames.root,
      keyChipClassNames.bordered,
      keyChipClassNames.size115,
    );
  });

  it('applies variant and size', () => {
    render(
      <KeyChip variant="plain" size={11}>
        OPS
      </KeyChip>,
    );

    expect(screen.getByText('OPS')).toHaveClass(keyChipClassNames.plain, keyChipClassNames.size11);
  });

  it('merges the consumer className onto the root', () => {
    render(<KeyChip className="card-key">DEV</KeyChip>);

    expect(screen.getByText('DEV')).toHaveClass('card-key');
  });
});
