/**
 * `link` — текстовая кнопка строки: моно-капс без подложки, рамки и полей
 * («Восстановить» в архиве, «Показать ещё»). Краску ей задаёт `ButtonTone`.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'error' | 'link';

/**
 * `compact` — `normal` для тесного ряда: тот же кегль 13, поля 8 / 12 и зазор 6
 * вместо 9 / 14 и 8. Кнопки мобильной шапки доски («Фильтры · N», «Ещё»,
 * «+ Новая задача», кадр TW-03.10) с полями `normal` не влезают в 375. `small`
 * мельче кадра — кегль 12.
 *
 * `touch` — `normal` с тач-целью 44 на узком экране (<768): кнопки
 * администратора на главной вики, WK-01.2 («цель 44»). На 768 и шире — ровно
 * `normal`; литерал 44 живёт в ките, а не в продукте (ADR-031).
 *
 * `composer` — строка набора чата (кадры CH-4.5.x, 4.6.x): высота 40, а ниже 768 — 44. Кегль 13 и
 * вес 600 — как у `normal`, поля `0 14`; кнопка-иконка — квадрат 40, ниже 768 — 44. Скрепка,
 * «Отправить» и «Отмена» правки встают в ряд с полем от 40; литералы 40 и 44 живут в ките (ADR-031).
 */
export type ButtonSize = 'small' | 'compact' | 'normal' | 'large' | 'touch' | 'composer';

export type ButtonIconPosition = 'left' | 'right';

/** Размер значка отдельно от размера кнопки, px (K-49): только значения кадров. */
export type ButtonIconSize = 13 | 15;

/**
 * Краска кнопки без заливки — текстовой (`link`) и рамочной (`secondary`). У
 * заливных вариантов краску задаёт сам вариант, и второй оси там не место.
 *
 * Смысловые имена, а не имена токенов — тот же словарь, что у тона пункта
 * `Popup` (`muted`, `danger`): `default` — `--ink`, `accent` — `--accT`,
 * `muted` — `--sub`, `danger` — `--err`.
 *
 * Рамочной кнопке ось нужна потому, что прототип красит её двояко и по смыслу:
 * действие на странице набрано основным текстом («Ещё», «Переименовать доску»,
 * «Сбросить фильтр», «Повторить»), а кнопка хрома и отказ от действия —
 * приглушённым («Поиск», «События», «Отмена»). Одной краской на всю роль
 * половина вхождений расходилась с макетом.
 */
export type ButtonTone = 'default' | 'accent' | 'muted' | 'danger';

/** Всё, что нужно ядру для расчёта вида кнопки, без типов конкретного фреймворка. */
export interface ButtonViewInput {
  variant?: ButtonVariant;
  /**
   * Только для `variant: 'link'` и `variant: 'secondary'`. Умолчание разное и
   * равно прежнему виду каждого: у ссылки `accent`, у рамочной `muted`.
   */
  tone?: ButtonTone;
  /**
   * Пунктирная рамка. Для `variant: 'secondary'` и `variant: 'link'`: у ссылки —
   * «Показать ещё» панели уведомлений (NF-11.13): рамка --line пунктиром, радиус
   * --rb, высота 32, на ≤ 767 — 44. Ширину задаёт раскладка потребителя.
   */
  dashed?: boolean;
  size?: ButtonSize;
  iconPosition?: ButtonIconPosition;
  iconOnly?: boolean;
  /**
   * Размер значка, px, — когда кадр задаёт его отдельно от размера кнопки:
   * «Открыть на доске» 15, карандаш «Изменить эпик/родителя» 13 (K-49, X-TW.2,
   * X-TW.3). Без него значок — по размеру кнопки: 14 / 16 / 20.
   */
  iconSize?: ButtonIconSize;
  hasIcon?: boolean;
  hasChildren?: boolean;
  loading?: boolean;
  disabled?: boolean;
  active?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ButtonView {
  className: string;
  isIconOnly: boolean;
  isDisabled: boolean;
  showSpinner: boolean;
  showLabel: boolean;
  iconBefore: boolean;
  iconAfter: boolean;
  dataActive: 'true' | undefined;
  ariaBusy: true | undefined;
  ariaPressed: boolean | undefined;
  ariaCurrent: 'page' | undefined;
  ariaDisabled: true | undefined;
  linkTabIndex: -1 | undefined;
}
