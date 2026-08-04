import { inputClassNames } from './classNames';
import type { InputView, InputViewInput } from './model/types';

export const resolveInputView = ({
  type = 'text',
  disabled = false,
  hasError = false,
  passwordVisible = false,
  className,
}: InputViewInput): InputView => {
  const isPassword = type === 'password';
  const isDisabled = disabled;

  return {
    rootClassName: [
      inputClassNames.root,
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
    showToggle: isPassword,
    inputType: isPassword && !passwordVisible ? 'password' : 'text',
    isDisabled,
  };
};
