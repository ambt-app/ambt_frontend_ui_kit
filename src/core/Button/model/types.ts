export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'error';

export type ButtonSize = 'small' | 'normal' | 'large';

export type ButtonIconPosition = 'left' | 'right';

/** Всё, что нужно ядру для расчёта вида кнопки, без типов конкретного фреймворка. */
export interface ButtonViewInput {
  variant?: ButtonVariant;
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
