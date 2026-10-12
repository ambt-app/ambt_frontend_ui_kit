import { type FC, type KeyboardEvent, useRef, useState } from 'react';
import {
  nextVersionIndex,
  resolveVersionListView,
  resolveVersionRowLabel,
  resolveVersionRowView,
  resolveVersionTabIndex,
  VERSION_LIST_SKELETON_WIDTHS,
} from '../../core';
import { Badge } from '../Badge';
import { Button } from '../Button';
import type { VersionListProps } from './model/types';

/**
 * История версий страницы вики (K-27). Логика — в ядре (`core/VersionList`),
 * здесь — разметка и клавиатура.
 *
 * Строки — кнопки в списке с одной остановкой Tab (roving `tabindex`): Tab
 * приходит на открытую версию, ↑ ↓ Home End двигают фокус, Enter и пробел
 * открывают. Открытая версия — `aria-current`, а не выбор значения: история —
 * навигация.
 */
export const VersionList: FC<VersionListProps> = ({
  items,
  label,
  selectedId,
  onSelect,
  status = 'ready',
  currentLabel = 'current',
  loadingLabel = 'Loading…',
  errorTitle = 'Could not load the history',
  errorText = 'Check the connection and try again.',
  retryLabel = 'Retry',
  onRetry,
  className,
  ...rest
}) => {
  const view = resolveVersionListView({ status, className });
  const listRef = useRef<HTMLUListElement>(null);
  /** Строка с остановкой Tab после хода стрелкой; `null` — по открытой версии. */
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const focusedIndex = focusedId === null ? -1 : items.findIndex((i) => i.id === focusedId);
  const tabIndex = focusedIndex >= 0 ? focusedIndex : resolveVersionTabIndex(items, selectedId);

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const fromId = (event.target as HTMLElement)
      .closest('[data-version-id]')
      ?.getAttribute('data-version-id');
    const from = items.findIndex((item) => item.id === fromId);
    const next = nextVersionIndex(items, from < 0 ? tabIndex : from, event.key);
    if (next === null) {
      return;
    }
    event.preventDefault();
    const item = items[next];
    if (!item) {
      return;
    }
    setFocusedId(item.id);
    listRef.current
      ?.querySelector<HTMLButtonElement>(`[data-version-id="${CSS.escape(item.id)}"]`)
      ?.focus();
  };

  return (
    <div {...rest} className={view.rootClassName} aria-busy={view.showSkeleton || undefined}>
      {view.showSkeleton ? (
        <>
          <span className={view.statusClassName} role="status">
            {loadingLabel}
          </span>
          {VERSION_LIST_SKELETON_WIDTHS.map((width) => (
            <div key={width} className={view.skeletonClassName} aria-hidden="true">
              <span className={view.skeletonTitleClassName} style={{ width: `${width}%` }} />
              <span className={view.skeletonMetaClassName} />
            </div>
          ))}
        </>
      ) : null}

      {view.showError ? (
        <div className={view.errorClassName} role="alert">
          <p className={view.errorTitleClassName}>{errorTitle}</p>
          <p className={view.errorTextClassName}>{errorText}</p>
          {onRetry ? (
            <Button size="small" variant="secondary" tone="default" onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      {view.showList ? (
        <ul
          ref={listRef}
          className={view.listClassName}
          aria-label={label}
          onKeyDown={handleKeyDown}
        >
          {items.map((item, index) => {
            const selected = item.id === selectedId;
            const row = resolveVersionRowView({ selected });
            return (
              <li key={item.id} className={view.itemClassName}>
                <button
                  type="button"
                  data-version-id={item.id}
                  className={row.className}
                  aria-current={selected || undefined}
                  aria-label={resolveVersionRowLabel({ ...item, currentLabel })}
                  tabIndex={index === tabIndex ? 0 : -1}
                  onFocus={() => setFocusedId(item.id)}
                  onClick={() => onSelect?.(item.id)}
                >
                  <span className={row.headClassName}>
                    <span className={row.titleClassName}>{item.title}</span>
                    {item.current ? <Badge status="neutral">{currentLabel}</Badge> : null}
                  </span>
                  <span className={row.metaClassName}>
                    <span className={row.authorClassName}>{item.author}</span>
                    {item.authorBadge ? <Badge status="neutral">{item.authorBadge}</Badge> : null}
                    {` · ${item.time}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
};
