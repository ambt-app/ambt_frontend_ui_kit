import { describe, expect, it } from 'vitest';
import { stopInteractiveEvent } from '../views/interactive';

/** WK-12: ProseMirror не обрабатывает нажатия по ссылке и кнопке узла. */
describe('stopInteractiveEvent', () => {
  const inside = (html: string): Element => {
    const root = document.createElement('span');
    root.innerHTML = html;
    return root.querySelector('i') as Element;
  };

  it.each([
    ['mousedown', '<a href="#"><i></i></a>', true],
    ['click', '<button type="button"><i></i></button>', true],
    ['mousedown', '<span><i></i></span>', false],
    ['keydown', '<a href="#"><i></i></a>', false],
  ])('%s in %s → %s', (type, html, expected) => {
    const event = new MouseEvent(type);
    Object.defineProperty(event, 'target', { value: inside(html) });
    expect(stopInteractiveEvent({ event })).toBe(expected);
  });
});
