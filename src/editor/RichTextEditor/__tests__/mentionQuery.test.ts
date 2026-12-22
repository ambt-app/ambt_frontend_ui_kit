import { Schema } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';
import { deletesText, isMentionQueryOpen } from '../extensions/mention';

const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'text*' },
    text: {},
  },
});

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

describe('deletesText', () => {
  const doc = schema.node('doc', null, [
    schema.node('paragraph', null, [schema.text('@скворцов вяв')]),
  ]);
  const state = EditorState.create({ doc });

  it('узнаёт стирание', () => {
    expect(deletesText(state.tr.delete(12, 13))).toBe(true);
  });

  it('не принимает вставку и замену за стирание', () => {
    expect(deletesText(state.tr.insertText('ы', 13))).toBe(false);
    expect(deletesText(state.tr.insertText('ы', 12, 13))).toBe(false);
  });

  it('не принимает пустую транзакцию за стирание', () => {
    expect(deletesText(state.tr)).toBe(false);
  });
});
