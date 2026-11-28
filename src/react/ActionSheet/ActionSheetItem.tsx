import { CheckIcon } from '@ambt-app/icons/react';
import { type FC, type MouseEvent, useId } from 'react';
import { hasContent, resolveActionSheetItemView } from '../../core';
import type { ActionSheetItemProps } from './model/types';

/**
 * Щелчок по пункту, выключенному без потери фокуса: Enter и пробел рождают тот
 * же `click`. `preventDefault` — «обработано» (1674fde), как у `PopupItem`.
 */
const preventActivation = (event: MouseEvent<HTMLButtonElement>): void => {
  event.preventDefault();
};

export const ActionSheetItem: FC<ActionSheetItemProps> = ({
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  selected,
  checked,
  checkRole,
  icon,
  trailing,
  hint,
  type = 'button',
  className,
  children,
  onClick,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const hintId = useId();
  const view = resolveActionSheetItemView({
    tone,
    disabled,
    focusableWhenDisabled,
    selected,
    checked,
    checkRole,
    // `Boolean`, а не `!= null`: у `icon={canEdit && <Icon />}` при `canEdit === false`
    // проп равен `false`, и колонка 20px с зазором 14 всё равно резервировалась бы
    // под пустой узел. Так же считает PopupItem.
    hasIcon: Boolean(icon),
    hasTrailing: Boolean(trailing),
    // `hasContent`, как у PopupItem: `hint={cond && '…'}` при `false` строки не даёт.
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
      {...rest}
      type={type}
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
      {/* Слот точки выбранного — как у `PopupItem`. */}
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
      {view.showHint ? (
        <span className={view.textClassName}>
          {label}
          {/* Описание, а не часть имени — довод у `PopupItem`. */}
          <span id={hintId} className={view.hintClassName} aria-hidden="true">
            {hint}
          </span>
        </span>
      ) : (
        label
      )}
      {view.showTrailing ? <span className={view.trailingClassName}>{trailing}</span> : null}
    </button>
  );
};
