import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

// AMBT-612: Chip снова во входе `/react`. Продукт берёт чип из кита, а не собирает свой (ADR-031).
// Вход тянет весь пакет, поэтому импорт динамический и с запасом по времени под нагрузкой.
describe('Chip public entry', () => {
  it('exports Chip from the react entry', async () => {
    const { Chip } = await import('../../index');

    render(
      <Chip dismissible dismissLabel="Убрать" data-testid="chip">
        Анна
      </Chip>,
    );

    expect(screen.getByTestId('chip')).toHaveTextContent('Анна');
    expect(screen.getByRole('button', { name: 'Убрать' })).toBeInTheDocument();
  }, 20_000);
});
