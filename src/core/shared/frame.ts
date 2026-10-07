/**
 * Отложить работу до следующего кадра. Возвращает отмену.
 *
 * Нужна наблюдателям размеров: правка размеров внутри колбэка
 * `ResizeObserver` давала бы «ResizeObserver loop completed with undelivered
 * notifications», а в следующем кадре та же правка — обычная запись до
 * раскладки. Без `requestAnimationFrame` — ближайшей задачей.
 */
export const scheduleFrame = (callback: () => void): (() => void) => {
  if (typeof requestAnimationFrame === 'function') {
    const frame = requestAnimationFrame(callback);
    return () => {
      cancelAnimationFrame(frame);
    };
  }
  const timer = setTimeout(callback, 0);
  return () => {
    clearTimeout(timer);
  };
};
