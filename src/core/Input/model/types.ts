export type InputType = 'text' | 'password';

export type InputVariant = 'default' | 'underline';

/** Всё, что нужно ядру для расчёта вида Input, без типов конкретного фреймворка. */
export interface InputViewInput {
  type?: InputType;
  variant?: InputVariant;
  disabled?: boolean;
  hasError?: boolean;
  passwordVisible?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface InputView {
  rootClassName: string;
  labelClassName: string;
  fieldClassName: string;
  controlClassName: string;
  toggleClassName: string;
  errorClassName: string;
  showToggle: boolean;
  /** Нативный type для `<input>` с учётом видимости пароля. */
  inputType: 'text' | 'password';
  isDisabled: boolean;
}
