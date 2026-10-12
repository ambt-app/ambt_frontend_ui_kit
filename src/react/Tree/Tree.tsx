import { ArrowIcon, PlusIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  flattenTree,
  resolveTreeIndent,
  resolveTreeKey,
  resolveTreeRowView,
  resolveTreeTabIndex,
  resolveTreeView,
  TREE_SKELETON_ROWS,
} from '../../core';
import { Button } from '../Button';
import type { TreeLabels, TreeProps } from './model/types';

const DEFAULT_LABELS: Required<TreeLabels> = {
  expand: (label) => `Expand “${label}”`,
  collapse: (label) => `Collapse “${label}”`,
  add: (label) => `New page inside “${label}”`,
  loading: 'Loading…',
  errorTitle: 'Could not load the pages',
  errorText: 'Check the connection and try again.',
  retry: 'Retry',
};

/**
 * Дерево страниц пространства (K-19). Логика — в ядре (`core/Tree`), здесь —
 * разметка, фокус и клавиатура.
 *
 * Один ряд держит остановку Tab (roving): открытая страница, а без неё — первый.
 * Стрелки ходят по видимым рядам, → и ← раскрывают и сворачивают, Enter и
 * пробел открывают. Tab с ряда — на его «+», дальше — вон из дерева. Шеврон —
 * для мыши и касания: клавиатуре хватает стрелок.
 */
export const Tree: FC<TreeProps> = ({
  label,
  items,
  expandedIds,
  onToggle,
  selectedId,
  onOpen,
  onAdd,
  addVisibility = 'hover',
  size = 'md',
  addRoot,
  status = 'ready',
  onRetry,
  labels: labelsProp,
  className,
  ...rest
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const view = resolveTreeView({ size, addVisibility, status, className });
  const rows = flattenTree(items, expandedIds);
  const treeRef = useRef<HTMLDivElement>(null);
  const idBase = useId();
  /** Ряд с остановкой Tab после хода стрелкой; `null` — по открытой странице. */
  const [focusedId, setFocusedId] = useState<string | null>(null);
  /** Предки ряда с остановкой Tab, от родителя к корню, — куда уйти фокусу, если ряд исчезнет. */
  const focusedAncestors = useRef<string[]>([]);
  const focusedIndex = focusedId === null ? -1 : rows.findIndex((r) => r.item.id === focusedId);
  const tabIndex = focusedIndex >= 0 ? focusedIndex : resolveTreeTabIndex(rows, selectedId);

  /** Запомнить ряд с остановкой Tab и цепочку его предков. */
  const holdTab = (id: string): void => {
    const ancestors: string[] = [];
    let parent = rows.find((row) => row.item.id === id)?.parentId ?? null;
    while (parent !== null) {
      ancestors.push(parent);
      const current: string = parent;
      parent = rows.find((row) => row.item.id === current)?.parentId ?? null;
    }
    focusedAncestors.current = ancestors;
    setFocusedId(id);
  };

  const focusRowById = (id: string): void => {
    holdTab(id);
    treeRef.current?.querySelector<HTMLElement>(`[data-tree-id="${CSS.escape(id)}"]`)?.focus();
  };

  const focusRow = (index: number): void => {
    const row = rows[index];
    if (row) {
      focusRowById(row.item.id);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    // Клавиши — только на самом ряду: у «+» Enter и пробел — его нажатие.
    const target = event.target as HTMLElement;
    const id = target.getAttribute('data-tree-id');
    if (id === null) {
      return;
    }
    const action = resolveTreeKey(
      rows,
      rows.findIndex((row) => row.item.id === id),
      event.key,
    );
    if (!action) {
      return;
    }
    event.preventDefault();
    if (action.type === 'focus') {
      focusRow(action.index);
    } else if (action.type === 'expand' || action.type === 'collapse') {
      onToggle(action.id, action.type === 'expand');
    } else {
      onOpen?.(action.id);
    }
  };

  const rowsShown = view.showTree && rows.length > 0;

  /**
   * Фокус потерян деревом: ряд с фокусом (или его «+») ушёл из документа —
   * ряд убрали, родителя свернули, дерево сменилось заглушками или сбоем.
   * Снимок — в рендере, пока старый узел ещё в документе: после коммита
   * «узел ушёл» и «фокус и так на `body`» (щелчок по пустому месту, адресная
   * строка) неотличимы.
   */
  const focusLost = useRef(false);
  const active = treeRef.current?.ownerDocument.activeElement ?? null;
  const activeRowId =
    active !== null && treeRef.current?.contains(active)
      ? (active.closest('[data-tree-id]')?.getAttribute('data-tree-id') ?? null)
      : null;
  if (activeRowId !== null && (!rowsShown || !rows.some((row) => row.item.id === activeRowId))) {
    focusLost.current = true;
  }

  // Пока дерево ждёт возврата фокуса, человек мог уйти сам — нажать мимо или
  // перевести фокус в другое место. Тогда возвращать нечего.
  useEffect(() => {
    const forget = (): void => {
      focusLost.current = false;
    };
    document.addEventListener('pointerdown', forget, true);
    document.addEventListener('focusin', forget, true);
    return () => {
      document.removeEventListener('pointerdown', forget, true);
      document.removeEventListener('focusin', forget, true);
    };
  }, []);

  // Ряд с остановкой Tab исчез снаружи — остановка уходит к ближайшему видимому
  // предку, иначе к открытой странице или первому ряду. Фокус — туда же, но
  // только если его потеряло само дерево и он всё ещё на `body`: фокус вне
  // дерева не трогаем. Пока ряды не на экране (заглушки, сбой), фокус ждёт.
  useLayoutEffect(() => {
    let target = focusedId;
    if (focusedId !== null && !rows.some((row) => row.item.id === focusedId)) {
      const ancestor = focusedAncestors.current.find((id) =>
        rows.some((row) => row.item.id === id),
      );
      target = ancestor ?? rows[resolveTreeTabIndex(rows, selectedId)]?.item.id ?? null;
      if (target !== focusedId) {
        setFocusedId(target);
      }
    }
    if (!focusLost.current || !rowsShown) {
      return;
    }
    focusLost.current = false;
    const doc = treeRef.current?.ownerDocument ?? document;
    const onBody = doc.activeElement === null || doc.activeElement === doc.body;
    const next = target ?? rows[resolveTreeTabIndex(rows, selectedId)]?.item.id ?? null;
    if (onBody && next !== null) {
      focusRowById(next);
    }
  });

  const stop = (event: MouseEvent): void => {
    event.stopPropagation();
  };

  return (
    <div {...rest} className={view.rootClassName} aria-busy={view.showSkeleton || undefined}>
      {view.showSkeleton ? (
        <div className={view.skeletonClassName}>
          <span className={view.statusClassName} role="status">
            {labels.loading}
          </span>
          {TREE_SKELETON_ROWS.map(({ level, width }, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: заглушки неизменны
              key={index}
              className={view.skeletonRowClassName}
              style={{ paddingLeft: resolveTreeIndent(level, size) }}
              aria-hidden="true"
            >
              <span className={view.skeletonCellClassName} />
              <span className={view.skeletonLineClassName} style={{ width: `${width}%` }} />
            </div>
          ))}
        </div>
      ) : null}

      {view.showError ? (
        <div className={view.errorClassName} role="alert">
          <p className={view.errorTitleClassName}>{labels.errorTitle}</p>
          <p className={view.errorTextClassName}>{labels.errorText}</p>
          {onRetry ? (
            <Button size="small" variant="secondary" tone="default" onClick={onRetry}>
              {labels.retry}
            </Button>
          ) : null}
        </div>
      ) : null}

      {view.showTree && rows.length > 0 ? (
        <div
          ref={treeRef}
          role="tree"
          aria-label={label}
          className={view.treeClassName}
          onKeyDown={handleKeyDown}
        >
          {rows.map((row, index) => {
            const { item } = row;
            const selected = item.id === selectedId;
            const rowView = resolveTreeRowView({
              selected,
              disabled: item.disabled,
              expanded: row.expanded,
            });
            const holdsTab = index === tabIndex;
            const canAdd = Boolean(onAdd) && !item.disabled;
            // Пометка читается описанием ряда: имя ряда — только название (без
            // подписи шеврона), и без связи «Перемещаемая страница» была бы
            // видна, но не слышна.
            const noteId = item.note ? `${idBase}-note-${index}` : undefined;
            return (
              // biome-ignore lint/a11y/useKeyWithClickEvents: клавиатура ряда — на дереве (стрелки, Enter, пробел)
              <div
                key={item.id}
                role="treeitem"
                data-tree-id={item.id}
                className={rowView.className}
                style={{ paddingLeft: resolveTreeIndent(row.level, size) }}
                aria-label={item.label}
                aria-level={row.level + 1}
                aria-posinset={row.posInSet}
                aria-setsize={row.setSize}
                aria-expanded={row.hasChildren ? row.expanded : undefined}
                aria-selected={selected}
                aria-disabled={item.disabled || undefined}
                aria-describedby={noteId}
                tabIndex={holdsTab ? 0 : -1}
                onFocus={(event) => {
                  if (event.target === event.currentTarget) {
                    holdTab(item.id);
                  }
                }}
                onClick={() => {
                  if (!item.disabled) {
                    onOpen?.(item.id);
                  }
                }}
              >
                <span className={rowView.toggleCellClassName}>
                  {row.hasChildren ? (
                    <button
                      type="button"
                      className={rowView.toggleClassName}
                      tabIndex={-1}
                      aria-label={
                        row.expanded ? labels.collapse(item.label) : labels.expand(item.label)
                      }
                      // Шеврон фокус не берёт: после нажатия клавиши снова идут
                      // ряду — стрелки ходят, Enter открывает страницу.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        stop(event);
                        onToggle(item.id, !row.expanded);
                        // Фокус — на ряд шеврона: он остаётся на месте, а ряд в
                        // свёрнутом поддереве, державший фокус, уходит из DOM.
                        focusRowById(item.id);
                      }}
                    >
                      <ArrowIcon aria-hidden />
                    </button>
                  ) : null}
                </span>
                <span className={rowView.labelClassName}>
                  <span className={rowView.titleClassName}>{item.label}</span>
                  {item.note ? (
                    <span id={noteId} className={rowView.noteClassName}>
                      {item.note}
                    </span>
                  ) : null}
                </span>
                {canAdd ? (
                  <button
                    type="button"
                    className={rowView.addClassName}
                    tabIndex={holdsTab ? 0 : -1}
                    aria-label={labels.add(item.label)}
                    onClick={(event) => {
                      stop(event);
                      onAdd?.(item.id);
                    }}
                  >
                    <PlusIcon aria-hidden />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {addRoot && !view.showSkeleton ? (
        <div className={view.footerClassName}>
          <button
            type="button"
            className={view.addRootClassName}
            aria-label={addRoot.ariaLabel}
            onClick={addRoot.onAdd}
          >
            {addRoot.label}
          </button>
        </div>
      ) : null}
    </div>
  );
};
