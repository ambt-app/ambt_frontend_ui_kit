import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Chip } from '../../index';

// AMBT-612: Chip снова во входе `/react`. Продукт берёт чип из кита, а не собирает свой (ADR-031).
// Импорт статический: вход тянет весь пакет, и динамический на загруженном раннере упирался в таймаут.
describe('Chip public entry', () => {
  it('exports Chip from the react entry', () => {
    render(
      <Chip dismissible dismissLabel="Убрать" data-testid="chip">
        Анна
      </Chip>,
    );

    expect(screen.getByTestId('chip')).toHaveTextContent('Анна');
    expect(screen.getByRole('button', { name: 'Убрать' })).toBeInTheDocument();
  });
});
