import type { FC, Ref } from 'react';
import { resolveFieldButtonView } from '../../core';
import type { FieldButtonProps } from './model/types';

/**
 * Плашка «подпись / значение ▾» — свойство задачи в шторке (прототип :1108–1125).
 *
 * Поповер плашка не открывает сама: она лишь триггер и якорь. Щелчок уходит в
 * `onClick`, открытость приходит обратно `expanded`. Esc компонент не
 * обрабатывает — его закрывает поповер.
 */
export const FieldButton: FC<FieldButtonProps> = ({
  label,
  value,
  tone = 'normal',
  mono = false,
  expanded = false,
  haspopup = 'dialog',
  readOnly = false,
  disabled,
  className,
  onClick,
  ref,
  ...rest
}) => {
  const view = resolveFieldButtonView({ tone, mono, expanded, haspopup, readOnly, className });

  const content = (
    <>
      <span className={view.labelClassName}>{label}</span>
      {/* Пробел между подписью и значением — как в разметке прототипа: без него
          имя кнопки склеивается («ДоскаРазработка») там, где подпись не блочная
          (движок без стилей). Визуально он схлопывается рядом с блоком. */}{' '}
      <span className={view.rowClassName}>
        <span className={view.valueClassName}>{value}</span>
        {/* Каретка — украшение: без aria-hidden она попадала бы в имя кнопки
            («Доска Разработка ▾»). */}
        {view.showCaret ? (
          <span className={view.caretClassName} aria-hidden="true">
            ▾
          </span>
        ) : null}
      </span>
    </>
  );

  // Сведение `Ref<HTMLElement>` к ref конкретного элемента безопасно: React в
  // `current` только пишет, и пишет туда именно этот элемент. TS его не
  // выводит сам лишь из-за изменяемого `current` у `RefObject`.
  if (!view.isButton) {
    // `onClick` сюда не идёт намеренно: статичная плашка — не орган управления.
    return (
      <div {...rest} ref={ref as Ref<HTMLDivElement>} className={view.className}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      {...rest}
      ref={ref as Ref<HTMLButtonElement>}
      className={view.className}
      disabled={disabled}
      aria-haspopup={view.ariaHaspopup}
      aria-expanded={view.ariaExpanded}
      onClick={onClick}
    >
      {content}
    </button>
  );
};
