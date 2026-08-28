import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { radioClassNames } from '../../../core/Radio';
import { Radio } from '../Radio';

// Контролируемая группа — единственный поддерживаемый способ собрать радиогруппу.
const Group = () => {
  const [value, setValue] = useState('a');

  return (
    <form data-testid="form">
      {(['a', 'b'] as const).map((option) => (
        <Radio
          key={option}
          name="g"
          value={option}
          checked={value === option}
          onCheckedChange={() => setValue(option)}
        >
          {option}
        </Radio>
      ))}
    </form>
  );
};

describe('Radio', () => {
  it('renders the label from children', () => {
    render(<Radio checked={false}>Accept</Radio>);

    expect(screen.getByRole('radio', { name: 'Accept' })).toBeInTheDocument();
  });

  it('supports controlled checked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Radio checked={false} onCheckedChange={onCheckedChange}>
        Accept
      </Radio>,
    );

    await user.click(screen.getByRole('radio', { name: 'Accept' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('radio', { name: 'Accept' })).not.toBeChecked();
  });

  it('does not select when disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Radio checked={false} disabled onCheckedChange={onCheckedChange}>
        Accept
      </Radio>,
    );

    await user.click(screen.getByRole('radio', { name: 'Accept' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Accept' }).closest('label')).toHaveClass(
      radioClassNames.disabled,
    );
  });

  // Регресс аудита перед 1.0.0: у неконтролируемой группы браузерный uncheck
  // соседа не порождал change, и React возвращал DOM к его props — форма
  // отправляла старое значение при двух визуально выбранных радио.
  it('переключает группу с общим name: DOM, класс и значение формы следуют выбору', async () => {
    const user = userEvent.setup();
    render(<Group />);

    const a = screen.getByRole('radio', { name: 'a' });
    const b = screen.getByRole('radio', { name: 'b' });
    expect(a).toBeChecked();

    await user.click(b);

    expect(b).toBeChecked();
    expect(a).not.toBeChecked();
    expect(b.closest('label')).toHaveClass(radioClassNames.checked);
    expect(a.closest('label')).not.toHaveClass(radioClassNames.checked);

    const form: HTMLFormElement = screen.getByTestId('form');
    expect(new FormData(form).get('g')).toBe('b');
  });
});
