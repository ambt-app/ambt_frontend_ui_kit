/**
 * `link` — текстовая кнопка строки: моно-капс без подложки, рамки и полей
 * («Восстановить» в архиве, «Показать ещё»). Краску ей задаёт `ButtonTone`.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'error' | 'link';

export type ButtonSize = 'small' | 'normal' | 'large';

export type ButtonIconPosition = 'left' | 'right';

/**
 * Краска текстовой кнопки. Действует только у `variant: 'link'`: у остальных
 * вариантов краску задаёт сам вариант, и второй оси там не место.
 *
 * Смысловые имена, а не имена токенов — тот же словарь, что у тона пункта
 * `Popup` (`muted`, `danger`): `accent` — `--accT`, `muted` — `--sub`,
 * `danger` — `--err`.
 */
export type ButtonTone = 'accent' | 'muted' | 'danger';

/** Всё, что нужно ядру для расчёта вида кнопки, без типов конкретного фреймворка. */
export interface ButtonViewInput {
  variant?: ButtonVariant;
  /** Только для `variant: 'link'`. По умолчанию `accent`. */
  tone?: ButtonTone;
  /** Пунктирная рамка. Только для `variant: 'secondary'`. */
  dashed?: boolean;
  size?: ButtonSize;
  iconPosition?: ButtonIconPosition;
  iconOnly?: boolean;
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
