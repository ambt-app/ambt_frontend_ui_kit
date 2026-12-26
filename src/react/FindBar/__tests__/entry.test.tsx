import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FindKeyAction } from '../../index';
import { FindBar, isFindShortcut, resolveFindKey } from '../../index';

// AMBT-717: ремоут чата видит только `/react`, поэтому клавиши строки поиска (README и FindBar
// велят ими пользоваться) должны быть во входе, а не только в core.
// Импорт статический: вход тянет весь пакет, и динамический на загруженном раннере упирался в таймаут.
describe('FindBar public entry', () => {
  it('exports FindBar from the react entry', () => {
    render(<FindBar label="Поиск в беседе" value="" onValueChange={() => {}} />);

    expect(screen.getByRole('search', { name: 'Поиск в беседе' })).toBeInTheDocument();
  });

  it('exports isFindShortcut from the react entry', () => {
    expect(isFindShortcut({ key: 'f', code: 'KeyF', metaKey: true })).toBe(true);
    expect(isFindShortcut({ key: 'f', code: 'KeyF' })).toBe(false);
  });

  it('exports resolveFindKey and the key types from the react entry', () => {
    const next: FindKeyAction | null = resolveFindKey({ key: 'Enter' });
    const prev: FindKeyAction | null = resolveFindKey({ key: 'Enter', shiftKey: true });
    const close: FindKeyAction | null = resolveFindKey({ key: 'Escape' });

    expect([next, prev, close]).toEqual(['next', 'prev', 'close']);
  });
});
