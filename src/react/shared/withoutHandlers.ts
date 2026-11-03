/**
 * Атрибуты без обработчиков событий (`on…`): недоступный чип (K-38, K-39) —
 * текст, и обработчик потребителя на нём открывал бы шторку щелчком мыши.
 */
export const withoutHandlers = <T extends object>(props: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(props).filter(([name]) => !/^on[A-Z]/.test(name)),
  ) as Partial<T>;
