import { CloseIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveFilterChipView } from '../../core/FilterChip';
import type { FilterChipProps } from './model/types';

/**
 * Чип фильтра панели поиска чата (CH-12). Логика — в ядре (`core/FilterChip`), здесь — разметка.
 *
 * Два элемента в пилюле: кнопка-тело (`aria-pressed`, у чипов с меню — `aria-haspopup`) и, если
 * передан `onDismiss`, отдельная кнопка ✕: вложенные кнопки недопустимы, а ✕ снимает фильтр,
 * не открывая меню. Остальные пропы (`onClick`, `aria-expanded`, `ref`) уходят на кнопку-тело.
 */
export const FilterChip: FC<FilterChipProps> = ({
  children,
  pressed = false,
  popup,
  onDismiss,
  dismissLabel = 'Remove filter',
  disabled = false,
  className,
  ...rest
}) => {
  const view = resolveFilterChipView({
    pressed,
    popup,
    dismissible: Boolean(onDismiss),
    disabled,
    className,
  });

  return (
    <span className={view.rootClassName}>
      <button
        type="button"
        {...rest}
        className={view.mainClassName}
        disabled={view.isDisabled}
        aria-pressed={view.isPressed}
        aria-haspopup={view.popup}
      >
        <span className={view.labelClassName}>{children}</span>
        {view.showCaret ? (
          <span className={view.caretClassName} aria-hidden="true">
            ▾
          </span>
        ) : null}
      </button>
      {view.showDismiss ? (
        <button
          type="button"
          className={view.dismissClassName}
          disabled={view.isDisabled}
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <CloseIcon width={10} height={10} />
        </button>
      ) : null}
    </span>
  );
};
