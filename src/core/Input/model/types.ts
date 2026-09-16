export type InputType = 'text' | 'password';

export type InputVariant = 'default' | 'underline';

/** Всё, что нужно ядру для расчёта вида Input, без типов конкретного фреймворка. */
export interface InputViewInput {
  type?: InputType;
  variant?: InputVariant;
  /** Поле кода: значение моноширинным капсом в поле 120px (ключ доски). */
  code?: boolean;
  disabled?: boolean;
  hasError?: boolean;
  /** Под полем есть подсказка (`hint`). */
  hasHint?: boolean;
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
  hintClassName: string;
  showToggle: boolean;
  /** Рисовать подсказку под полем — ниже ошибки, если та есть. */
  showHint: boolean;
  /** Нативный type для `<input>` с учётом видимости пароля. */
  inputType: 'text' | 'password';
  isDisabled: boolean;
  /**
   * Поле кода. Адаптер ставит контролу умолчания набора кода — без проверки
   * орфографии и с заглавными на экранной клавиатуре; потребитель их перебивает.
   */
  isCode: boolean;
}
