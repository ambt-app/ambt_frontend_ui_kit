import { CheckIcon } from '@ambt-app/icons/react';
import { type FC, type MouseEvent, useId } from 'react';
import { hasContent, resolvePopupItemView } from '../../core';
import type { PopupItemProps } from './model/types';

/**
 * Щелчок по пункту, выключенному без потери фокуса. Enter и пробел на кнопке
 * рождают тот же `click`, так что гасится и выбор с клавиатуры. `preventDefault`
 * — договорённость кита «обработано» (1674fde): меню по нему не закрывается, а
 * кнопка формы не отправляет форму.
 */
const preventActivation = (event: MouseEvent<HTMLButtonElement>): void => {
  event.preventDefault();
};

/** Пункт — `<button>`, а не `<div>`: клавиатура и `disabled` достаются бесплатно. */
export const PopupItem: FC<PopupItemProps> = ({
  type = 'button',
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  icon,
  dot = false,
  selected,
  checked,
  checkRole,
  counter,
  keyLabel,
  trailing,
  hint,
  className,
  children,
  onClick,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const hintId = useId();
  const view = resolvePopupItemView({
    tone,
    disabled,
    focusableWhenDisabled,
    hasIcon: Boolean(icon),
    hasDot: dot,
    selected,
    checked,
    checkRole,
    // Счётчик «0» — валидное значение, поэтому проверка на null, а не на falsy.
    hasCounter: counter != null,
    hasKey: Boolean(keyLabel),
    hasTrailing: Boolean(trailing),
    // `hasContent`, а не `Boolean`: `hint={!columns && '…'}` при колонках даёт
    // `false`, и пустая вторая строка не должна описывать пункт.
    hasHint: hasContent(hint),
    className,
  });
  // Описание потребителя не вытесняется подсказкой, а дополняется ей — как в `Input`.
  const describedBy =
    [ariaDescribedBy, view.showHint ? hintId : undefined].filter(Boolean).join(' ') || undefined;
  const label = <span className={view.labelClassName}>{children}</span>;

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: роль вычисляется — `menuitemradio` или `menuitemcheckbox` у пункта выбора, ему и только ему ставится `aria-checked` (у `menuitem` он `undefined`)
    <button
      type={type}
      {...rest}
      className={view.className}
      role={view.role}
      aria-checked={view.ariaChecked}
      disabled={view.disabled}
      aria-disabled={view.ariaDisabled ?? rest['aria-disabled']}
      aria-describedby={describedBy}
      // Обработчик потребителя у пункта, выключенного без потери фокуса, не
      // зовётся: нативный `disabled` не пропустил бы щелчок вовсе.
      onClick={view.ariaDisabled ? preventActivation : onClick}
    >
      {/* Слот точки выбранного — первым, левее иконки, как у K-07 и K-17. Точка
          только рисует: выбранное роль `menuitem` не несёт (этап А). */}
      {view.showSelection ? (
        <span className={view.selectionClassName} aria-hidden="true">
          {view.showSelectionDot ? <span className={view.selectionDotClassName} /> : null}
        </span>
      ) : null}
      {/* Колонка отметки ✓ — пункт выбора меню (K-53): первой, как точка выбранного. */}
      {view.showCheck ? (
        <span className={view.checkClassName} aria-hidden="true">
          {view.showCheckIcon ? <CheckIcon className={view.checkIconClassName} /> : null}
        </span>
      ) : null}
      {view.showIcon ? <span className={view.iconClassName}>{icon}</span> : null}
      {view.showDot ? <span className={view.dotClassName} /> : null}
      {view.showHint ? (
        <span className={view.textClassName}>
          {label}
          {/* Подсказка — описание пункта, а не часть имени: имя кнопки собирается
              из её текста, и без `aria-hidden` скринридер прочёл бы подсказку
              дважды — в имени и в описании. `aria-describedby` текст скрытого
              узла берёт: узел указан прямо. Погашенный пункт в фокусе меню
              остаётся, и причина читается и у него. */}
          <span id={hintId} className={view.hintClassName} aria-hidden="true">
            {hint}
          </span>
        </span>
      ) : (
        label
      )}
      {view.showCounter ? <span className={view.counterClassName}>{counter}</span> : null}
      {view.showKey ? <span className={view.keyClassName}>{keyLabel}</span> : null}
      {view.showTrailing ? <span className={view.trailingClassName}>{trailing}</span> : null}
    </button>
  );
};
