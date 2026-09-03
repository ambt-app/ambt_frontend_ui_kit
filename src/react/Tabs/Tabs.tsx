import { type FC, type KeyboardEvent, useId, useRef } from 'react';
import {
  edgeEnabledTabIndex,
  nextEnabledTabIndex,
  resolveTabsItemView,
  resolveTabsView,
  tabsItemElementId,
} from '../../core';
import type { TabsProps } from './model/types';

/** Шаг стрелки по ряду. Ноль — клавиша не наша. */
const arrowStep = (key: string): number => {
  if (key === 'ArrowRight') {
    return 1;
  }
  if (key === 'ArrowLeft') {
    return -1;
  }
  return 0;
};

/**
 * Ряд переключателей: подчёркнутые табы, сегментированный переключатель и лента
 * колонок с точками и счётчиками — один компонент, потому что семантика,
 * клавиатура и связь с панелью у них общие, а различается только оформление.
 *
 * Выбор активируется сразу на стрелке (automatic activation), а не отдельным
 * Enter: содержимое панели меняется дёшево, и лишнее подтверждение здесь только
 * добавляет нажатие. Фокус едет за выбором — иначе следующая стрелка считалась
 * бы от пункта, который уже не активен и потому вышел из порядка обхода.
 */
export const Tabs: FC<TabsProps> = ({
  items,
  activeId,
  onChange,
  variant = 'underline',
  label,
  panelId,
  idPrefix,
  scrollable,
  className,
  ...rest
}) => {
  const generatedPrefix = useId();
  const prefix = idPrefix ?? generatedPrefix;
  const rowRef = useRef<HTMLDivElement>(null);
  const view = resolveTabsView({ variant, scrollable, className });

  const select = (id: string): void => {
    onChange(id);
    rowRef.current?.querySelector<HTMLButtonElement>(`[data-tab-id="${id}"]`)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const from = items.findIndex((item) => item.id === activeId);
    const step = arrowStep(event.key);
    const isHome = event.key === 'Home';
    const isEnd = event.key === 'End';
    if (step === 0 && !isHome && !isEnd) {
      return;
    }
    event.preventDefault();

    let index = from;
    if (step !== 0) {
      index = nextEnabledTabIndex(items, from, step);
    } else {
      index = edgeEnabledTabIndex(items, isHome ? 'first' : 'last');
    }
    const next = items[index];
    if (next && next.id !== activeId) {
      select(next.id);
    }
  };

  return (
    <div
      {...rest}
      ref={rowRef}
      className={view.className}
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        const itemView = resolveTabsItemView({
          variant,
          active: isActive,
          disabled: item.disabled,
          dot: item.dot,
        });
        return (
          <button
            key={item.id}
            type="button"
            id={tabsItemElementId(prefix, item.id)}
            data-tab-id={item.id}
            className={itemView.className}
            role="tab"
            aria-selected={isActive}
            aria-controls={panelId}
            disabled={item.disabled}
            // Из ряда фокусом достижима только активная вкладка: остальные
            // листаются стрелками, а Tab уводит к содержимому панели.
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.id)}
          >
            {itemView.dotClassName ? (
              <span aria-hidden="true" className={itemView.dotClassName} />
            ) : null}
            <span className={itemView.labelClassName}>{item.label}</span>
            {item.count === undefined ? null : (
              <span className={itemView.countClassName}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};
