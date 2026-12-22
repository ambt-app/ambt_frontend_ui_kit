import { describe, expect, it } from 'vitest';
import { isMentionQueryOpen } from '../extensions/mention';

// AMBT-651: имя и фамилия — два слова, поэтому запрос после «@» может содержать пробел,
// но не любой: иначе подсказка залипала бы над обычным текстом.
describe('isMentionQueryOpen', () => {
  it.each(['', 'скв', 'скворцов вяч', 'скворцов ', 'вяч скворцов', 'иван иванов петрович'])(
    'держит запрос «%s» открытым',
    (query) => {
      expect(isMentionQueryOpen(query)).toBe(true);
    },
  );

  it.each([' ', ' у входа', '  ', 'скворцов  ', 'скв  вяч', 'скв \n'])(
    'закрывает запрос «%s»',
    (query) => {
      expect(isMentionQueryOpen(query)).toBe(false);
    },
  );
});
