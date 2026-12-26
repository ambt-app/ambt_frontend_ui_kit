import { CloseIcon, SearchIcon } from '@ambt-app/icons/react';
import { type FC, useRef } from 'react';
import { resolveSearchFieldView } from '../../core/SearchField';
import type { SearchFieldProps } from './model/types';

/**
 * Строка поиска (CH-12, CH-13): рамка с лупой, `<input type="search">` и кнопкой очистки.
 * Логика — в ядре (`core/SearchField`), здесь — разметка. Поле управляемое: `value` и `onChange`
 * как у обычного `<input>`; именем служит `aria-label` (подписи над полем у строки поиска нет).
 */
export const SearchField: FC<SearchFieldProps> = ({
  size = 'md',
  onClear,
  clearLabel = 'Clear',
  disabled = false,
  className,
  ref,
  ...rest
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasValue = String(rest.value ?? '') !== '';
  const view = resolveSearchFieldView({
    size,
    hasValue,
    clearable: Boolean(onClear),
    disabled,
    className,
  });

  return (
    <div className={view.rootClassName}>
      <span className={view.iconClassName} aria-hidden="true">
        <SearchIcon />
      </span>
      <input
        enterKeyHint="search"
        autoComplete="off"
        {...rest}
        ref={(node) => {
          inputRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        type="search"
        disabled={view.isDisabled}
        className={view.controlClassName}
      />
      {view.showClear ? (
        <button
          type="button"
          className={view.clearClassName}
          aria-label={clearLabel}
          onClick={() => {
            onClear?.();
            inputRef.current?.focus();
          }}
        >
          <CloseIcon />
        </button>
      ) : null}
    </div>
  );
};
