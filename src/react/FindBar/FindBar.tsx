import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from '@ambt-app/icons/react';
import type { FC, KeyboardEvent } from 'react';
import { resolveFindBarView, resolveFindKey } from '../../core/FindBar';
import { SearchField } from '../SearchField';
import type { FindBarProps } from './model/types';

/**
 * Строка быстрого поиска в открытой беседе (CH-13). Логика — в ядре (`core/FindBar`), здесь —
 * разметка. Поле, состояние («1 из 7»), ↑ ↓, «Расширенный поиск», ✕; Enter / ⇧Enter / Esc в поле
 * листают и закрывают. Данные и запрос — у потребителя: компонент ничего не ищет.
 *
 * ⌘F / Ctrl+F и лупа в шапке — вне строки: чат ловит сочетание сам (`isFindShortcut`) и
 * фокусирует поле через `inputRef`.
 */
export const FindBar: FC<FindBarProps> = ({
  value,
  onValueChange,
  inputRef,
  inputProps,
  label,
  placeholder,
  status,
  statusTone = 'default',
  navDisabled = false,
  onPrev,
  onNext,
  onClose,
  prevLabel = 'Previous match',
  nextLabel = 'Next match',
  closeLabel = 'Close search',
  advancedLabel,
  advancedHref,
  onAdvanced,
  variant = 'page',
  className,
  ...rest
}) => {
  const view = resolveFindBarView({ variant, statusTone, className });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const action = resolveFindKey(event.nativeEvent);
    if (action === null) {
      return;
    }
    event.preventDefault();
    if (action === 'close') {
      onClose?.();
    } else if (!navDisabled) {
      (action === 'next' ? onNext : onPrev)?.();
    }
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: <search> не знают Safari до 17 и типы пропсов (HTMLDivElement); landmark даёт role
    <div {...rest} className={view.rootClassName} role="search" aria-label={label}>
      <SearchField
        {...inputProps}
        ref={inputRef}
        size="sm"
        className={view.fieldClassName}
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {/* Живая область есть всегда: объявляется текст, появившийся в уже стоящем узле, а узел,
          возникший вместе с текстом, скринридеры обычно пропускают. */}
      <span className={view.statusClassName} role="status">
        {status}
      </span>
      <button
        type="button"
        className={view.prevClassName}
        aria-label={prevLabel}
        disabled={navDisabled}
        onClick={onPrev}
      >
        <ArrowUpIcon />
      </button>
      <button
        type="button"
        className={view.nextClassName}
        aria-label={nextLabel}
        disabled={navDisabled}
        onClick={onNext}
      >
        <ArrowDownIcon />
      </button>
      {advancedLabel ? (
        advancedHref ? (
          <a className={view.advancedClassName} href={advancedHref} onClick={onAdvanced}>
            {advancedLabel}
          </a>
        ) : (
          <button type="button" className={view.advancedClassName} onClick={onAdvanced}>
            {advancedLabel}
          </button>
        )
      ) : null}
      <button
        type="button"
        className={view.closeClassName}
        aria-label={closeLabel}
        onClick={onClose}
      >
        <CloseIcon />
      </button>
    </div>
  );
};
