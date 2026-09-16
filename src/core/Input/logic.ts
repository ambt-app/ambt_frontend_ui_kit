import { inputClassNames } from './classNames';
import type { InputView, InputViewInput } from './model/types';

const variantClass = {
  default: null,
  underline: inputClassNames.underline,
} as const;

export const resolveInputView = ({
  type = 'text',
  variant = 'default',
  code = false,
  disabled = false,
  hasError = false,
  hasHint = false,
  passwordVisible = false,
  className,
}: InputViewInput): InputView => {
  const isPassword = type === 'password';
  const isDisabled = disabled;

  return {
    rootClassName: [
      inputClassNames.root,
      variantClass[variant],
      code ? inputClassNames.code : null,
      hasError ? inputClassNames.error : null,
      isDisabled ? inputClassNames.disabled : null,
      isPassword ? inputClassNames.password : null,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    labelClassName: inputClassNames.label,
    fieldClassName: inputClassNames.field,
    controlClassName: inputClassNames.control,
    toggleClassName: [
      inputClassNames.toggle,
      isPassword && passwordVisible ? inputClassNames.toggleVisible : null,
    ]
      .filter(Boolean)
      .join(' '),
    errorClassName: inputClassNames.errorMessage,
    hintClassName: inputClassNames.hint,
    showToggle: isPassword,
    showHint: hasHint,
    inputType: isPassword && !passwordVisible ? 'password' : 'text',
    isDisabled,
    isCode: code,
  };
};
