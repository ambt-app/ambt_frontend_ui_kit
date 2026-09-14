/** Открытые меню в порядке открытия. Токен — любой объект, свой у каждого открытия. */
const openMenus: object[] = [];

/**
 * Отметить меню открытым. Возвращает снятие отметки.
 *
 * Esc меню слушает документ в захвате, а слушатели одной фазы на одном узле
 * срабатывают в порядке добавления. При двух открытых меню — второе открыли с
 * клавиатуры, не закрыв первое (Shift+Tab из меню доски до «⋯» карточки, Enter)
 * — Esc брало бы старое: закрывало его и уводило фокус к его якорю, а новое, с
 * фокусом, оставалось открытым и без стрелок. Esc принадлежит последнему
 * открытому, как слою поверх (`isTopOpenMenu`).
 */
export const registerOpenMenu = (token: object): (() => void) => {
  openMenus.push(token);
  return () => {
    const index = openMenus.lastIndexOf(token);
    if (index !== -1) {
      openMenus.splice(index, 1);
    }
  };
};

/** Последнее ли это из открытых меню. */
export const isTopOpenMenu = (token: object): boolean => openMenus[openMenus.length - 1] === token;
