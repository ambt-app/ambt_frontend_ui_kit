/**
 * Сторона шторки: `right` — справа (ADR-030), `left` — слева от края рейла:
 * панель «Страницы» вики на 768 (K-31, WK-03.4).
 */
export type DrawerSide = 'right' | 'left';

/**
 * Ширина панели справа (ADR-030, открытый вопрос о ширине; ADR-074, решение 1,
 * п. 4): `default` — 760, задача и организация; `narrow` — 440 (K-42), карточка
 * человека. Число живёт в ките (ADR-031), продукт выбирает вариант. На ≤ 767
 * панель во всю ширину при любом варианте; у `side="left"` ширина своя, 320.
 */
export type DrawerWidth = 'default' | 'narrow';

/** Всё, что нужно ядру для расчёта вида шторки, без типов конкретного фреймворка. */
export interface DrawerViewInput {
  /** Сторона. По умолчанию `right`. */
  side?: DrawerSide;
  /** Ширина панели справа. По умолчанию `default`. */
  width?: DrawerWidth;
  /**
   * Без шапки, полей и подвала кита: шапку и «Закрыть ✕» рисует содержимое —
   * у дерева вики своя шапка пространства (K-31). Имя панели — `title`.
   */
  flush?: boolean;
  /** Панель уезжает вправо: пока идёт выход, гаснет и затемнение. */
  closing?: boolean;
  /** Над заголовком есть ряд overline: «Закрыть» встаёт в него, заголовок — под ряд. */
  hasOverline?: boolean;
  /** В заголовке своё содержимое вместо строки `title` — поле правки названия. */
  hasHeading?: boolean;
  /** Правая группа подвала — кнопки. */
  hasActions?: boolean;
  /** Левая группа подвала — ссылка-действие и пометки. */
  hasActionsStart?: boolean;
  /** Полоса над подвалом (`dock`). */
  hasDock?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface DrawerView {
  /** Слой с затемнением. */
  className: string;
  panelClassName: string;
  /** Корень раскладки `DrawerContent`: шапка, тело, полоса и подвал. */
  contentClassName: string;
  /** Шапка; с overline — с модификатором раскладки «ряд над заголовком». */
  headerClassName: string;
  /** Ряд над заголовком: узлы слота overline и «Закрыть ✕» у правого края. */
  overlineClassName: string;
  /** Рисовать ряд overline — и «Закрыть» в нём, а не справа от колонки имени. */
  showOverline: boolean;
  infoClassName: string;
  titleClassName: string;
  subtitleClassName: string;
  closeClassName: string;
  /** Прокручиваемое содержимое: прокрутка на нём, а не на слое. */
  bodyClassName: string;
  /**
   * Панель названа видимым заголовком (`aria-labelledby`). Нет — когда в
   * заголовке своё содержимое: имя h2 с полем внутри берётся из значения поля,
   * и шторка переименовывалась бы на каждый набранный символ. Тогда имя даёт
   * строка `title` (`aria-label`).
   */
  labelledByHeading: boolean;
  /** Подвал: после тела, вне его прокрутки, прибит к низу панели. */
  actionsClassName: string;
  actionsStartClassName: string;
  /** Распорка между левой группой и кнопками — пустой `<span style="flex:1">` прототипа. */
  actionsSpacerClassName: string;
  dockClassName: string;
  /** Полоса над подвалом есть. */
  showDock: boolean;
  /** Подвал есть: передана хотя бы одна из групп. */
  showActions: boolean;
  /** Шапка, тело с прокруткой и подвал кита. Нет — у `flush`: содержимое сразу в панели. */
  showChrome: boolean;
  /** Левая группа и распорка за ней. Без неё подвал — ряд кнопок справа. */
  showActionsStart: boolean;
}
