import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { textClassNames } from '../../../core';
import { Text } from '../Text';

describe('Text', () => {
  it('по умолчанию — body-regular в параграфе', () => {
    render(<Text>Текст интерфейса</Text>);

    const node = screen.getByText('Текст интерфейса');

    expect(node.tagName).toBe('P');
    expect(node).toHaveClass(textClassNames.root, textClassNames['body-regular']);
  });

  it('вариант и тег доезжают до разметки', () => {
    render(
      <Text variant="display-h1" as="h1">
        Доски проекта
      </Text>,
    );

    const node = screen.getByRole('heading', { level: 1 });

    expect(node).toHaveTextContent('Доски проекта');
    expect(node).toHaveClass(textClassNames['display-h1']);
  });

  it.each(['body-title-medium', 'body-title-accent', 'body-item-medium', 'mono-caps'] as const)(
    'ступень %s доезжает до разметки',
    (variant) => {
      render(<Text variant={variant}>Маркетинг</Text>);

      expect(screen.getByText('Маркетинг')).toHaveClass(
        textClassNames.root,
        textClassNames[variant],
      );
    },
  );

  it('класс потребителя добавляется к собственным', () => {
    render(
      <Text variant="mono-small" className="task-key">
        AMB-214
      </Text>,
    );

    expect(screen.getByText('AMB-214')).toHaveClass(
      textClassNames.root,
      textClassNames['mono-small'],
      'task-key',
    );
  });
});
