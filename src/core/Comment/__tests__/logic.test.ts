import { describe, expect, it } from 'vitest';
import { commentClassNames } from '../classNames';
import {
  canSaveComment,
  isCommentLinkHref,
  resolveCommentLabel,
  resolveCommentView,
} from '../logic';

describe('resolveCommentView', () => {
  it('draws a plain comment without actions', () => {
    const view = resolveCommentView({});

    expect(view.rootClassName).toBe(commentClassNames.root);
    expect(view).toMatchObject({
      showEdited: false,
      showActions: false,
      showEdit: false,
      showDelete: false,
      showEditor: false,
    });
  });

  // NF-07.19: «Изменить» — автору, «Удалить» — автору и администратору.
  it('shows only the actions the consumer gave', () => {
    expect(resolveCommentView({ canDelete: true })).toMatchObject({
      showActions: true,
      showEdit: false,
      showDelete: true,
    });
    expect(resolveCommentView({ canEdit: true, canDelete: true })).toMatchObject({
      showEdit: true,
      showDelete: true,
    });
  });

  // Правка на месте прячет действия и текст.
  it('swaps the text and the actions for the editor while editing', () => {
    expect(resolveCommentView({ editing: true, canEdit: true, canDelete: true })).toMatchObject({
      showActions: false,
      showEdit: false,
      showDelete: false,
      showEditor: true,
    });
  });

  it('marks a highlighted comment, a former member and an edit', () => {
    const view = resolveCommentView({
      highlighted: true,
      former: true,
      edited: true,
      className: 'x',
    });

    expect(view.rootClassName).toBe(
      `${commentClassNames.root} ${commentClassNames.highlighted} ${commentClassNames.former} x`,
    );
    expect(view.showEdited).toBe(true);
  });
});

describe('resolveCommentLabel', () => {
  // Точное время — в доступном имени: на таче подсказки нет.
  it('names the comment by the author and the exact time', () => {
    expect(
      resolveCommentLabel({
        author: 'Д. Соколова',
        time: '12 мин назад',
        timeTitle: '5 октября 2026, 14:20',
      }),
    ).toBe('Д. Соколова, 5 октября 2026, 14:20');
    expect(resolveCommentLabel({ author: 'Т. Алиев', time: 'вчера, 09:10' })).toBe(
      'Т. Алиев, вчера, 09:10',
    );
  });

  // K-32: метка автора — словами потребителя сразу после имени.
  it('puts the author badge wording right after the name', () => {
    expect(
      resolveCommentLabel({
        author: 'К. Кузнецова',
        authorBadgeLabel: 'через AI-агента',
        time: '5 мин назад',
        timeTitle: '10 октября 2026, 14:07',
      }),
    ).toBe('К. Кузнецова через AI-агента, 10 октября 2026, 14:07');
  });
});

describe('canSaveComment', () => {
  // NF-07: пустым сохранить нельзя.
  it('refuses an empty or blank edit', () => {
    expect(canSaveComment('')).toBe(false);
    expect(canSaveComment(' \n\t')).toBe(false);
    expect(canSaveComment('ок')).toBe(true);
  });

  // Ошибка правки (длина сверх предела) — сохранить тоже нельзя.
  it('refuses an edit with an error', () => {
    expect(canSaveComment('длинный текст', 'Не длиннее 10 000 символов.')).toBe(false);
    expect(canSaveComment('ок', '')).toBe(true);
  });
});

describe('isCommentLinkHref', () => {
  // ADR-064: ссылкой становится только http(s) — белый список, а не фильтр.
  it('lets only http and https through', () => {
    expect(isCommentLinkHref('https://wiki.taiga.team/ops/stand')).toBe(true);
    expect(isCommentLinkHref('http://example.com')).toBe(true);
    expect(isCommentLinkHref('javascript:alert(1)')).toBe(false);
    expect(isCommentLinkHref('data:text/html,x')).toBe(false);
    expect(isCommentLinkHref('mailto:a@b.c')).toBe(false);
    expect(isCommentLinkHref('https://')).toBe(false);
  });
});
