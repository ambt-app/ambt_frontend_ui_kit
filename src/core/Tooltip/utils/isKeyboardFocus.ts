/**
 * Фокус с клавиатуры ли. Касание в Chrome на Android и на Windows с тачем тоже
 * даёт кнопке фокус, но `:focus-visible` ему не ставит. Движок без
 * `:focus-visible` считает таким любой.
 */
export const isKeyboardFocus = (node: Element): boolean => {
  try {
    return node.matches(':focus-visible');
  } catch {
    return true;
  }
};
