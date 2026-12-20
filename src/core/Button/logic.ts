import { buttonClassNames } from './classNames';
import type { ButtonIconSize, ButtonTone, ButtonView, ButtonViewInput } from './model/types';

const variantClass = {
  primary: buttonClassNames.primary,
  secondary: buttonClassNames.secondary,
  ghost: buttonClassNames.ghost,
  error: buttonClassNames.error,
  link: buttonClassNames.link,
} as const;

const toneClass: Record<ButtonTone, string> = {
  default: buttonClassNames.toneDefault,
  accent: buttonClassNames.toneAccent,
  muted: buttonClassNames.toneMuted,
  danger: buttonClassNames.toneDanger,
};

const iconSizeClass: Record<ButtonIconSize, string> = {
  13: buttonClassNames.iconSize13,
  15: buttonClassNames.iconSize15,
};

const sizeClass = {
  small: buttonClassNames.small,
  compact: buttonClassNames.compact,
  normal: buttonClassNames.normal,
  large: buttonClassNames.large,
  touch: buttonClassNames.touch,
  composer: buttonClassNames.composer,
} as const;

/**
 * Инвариант проверяем только в dev-сборке приложения-потребителя.
 * `import.meta.env` задаёт бандлер приложения, для библиотеки его нет, поэтому
 * читаем `process.env.NODE_ENV`: значение не инлайнится при сборке пакета и
 * подставляется бандлером потребителя. `typeof` — на случай окружения без `process`.
 */
const isDevBuild = (): boolean =>
  typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';

export const assertButtonProps = ({ iconOnly, hasChildren }: ButtonViewInput): void => {
  if (isDevBuild() && iconOnly && hasChildren) {
    throw new Error('Button: iconOnly cannot be used together with children');
  }
};

export const resolveButtonView = ({
  variant = 'primary',
  tone,
  dashed = false,
  size = 'normal',
  iconPosition = 'left',
  iconOnly = false,
  iconSize,
  hasIcon = false,
  hasChildren = false,
  loading = false,
  disabled = false,
  active,
  className,
}: ButtonViewInput): ButtonView => {
  // Умолчание тона — прежний вид варианта: у ссылки акцентный, у рамочной
  // приглушённый. Одного общего быть не может — до появления оси у рамочной
  // краска была `--sub`, и любой другой дефолт перекрасил бы разом все кнопки
  // всех продуктов.
  const toneValue = tone ?? (variant === 'link' ? 'accent' : 'muted');
  const isIconOnly = iconOnly || (hasIcon && !hasChildren);
  const isDisabled = disabled || loading;
  // Иконка остаётся в потоке и на время загрузки — иначе кнопка теряет её
  // ширину и прыгает. Гасит её стиль, спиннер встаёт сверху по центру.
  const showIcon = hasIcon;

  return {
    className: [
      buttonClassNames.root,
      variantClass[variant],
      // Тон — краска кнопок без заливки; у заливных его класс не выдаётся
      // вовсе, чтобы не заводить второго писателя цвета поверх варианта.
      variant === 'link' || variant === 'secondary' ? toneClass[toneValue] : null,
      // Пунктир — у рамочной кнопки и у ссылки «Показать ещё» (K-15, NF-11.13:
      // ссылка в пунктирной рамке во всю ширину); у заливных пунктира в
      // прототипе нет ни одного вхождения.
      dashed && (variant === 'secondary' || variant === 'link') ? buttonClassNames.dashed : null,
      sizeClass[size],
      isIconOnly ? buttonClassNames.iconOnly : null,
      iconSize === undefined ? null : iconSizeClass[iconSize],
      loading ? buttonClassNames.loading : null,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    isIconOnly,
    isDisabled,
    showSpinner: loading,
    showLabel: !isIconOnly && hasChildren,
    iconBefore: showIcon && (isIconOnly || iconPosition === 'left'),
    iconAfter: showIcon && !isIconOnly && iconPosition === 'right',
    dataActive: active ? 'true' : undefined,
    ariaBusy: loading || undefined,
    ariaPressed: active,
    ariaCurrent: active ? 'page' : undefined,
    ariaDisabled: isDisabled || undefined,
    linkTabIndex: isDisabled ? -1 : undefined,
  };
};
