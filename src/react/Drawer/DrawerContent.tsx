import {
  createContext,
  type FC,
  type PropsWithChildren,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';
import {
  drawerClassNames,
  hasContent,
  resolveDrawerView,
  trackSheetKeyboardInset,
} from '../../core';
import type { DrawerContentProps } from './model/types';

/**
 * Раскладку рисует сам `Drawer`: тогда подъём над клавиатурой ведёт он, а
 * раскладке остаётся только разметка.
 */
export const DrawerChromeContext = createContext(false);

/**
 * Раскладка шторки без слоя (ADR-074, решение 3): шапка с overline, заголовок,
 * «Закрыть ✕», тело с прокруткой, полоса над подвалом и подвал — ровно то, что
 * `Drawer` рисует в своей панели. Слоя, затемнения, анимации, Esc и возврата
 * фокуса здесь нет: их держит шторка вокруг.
 *
 * Для содержимого шторки сущности в хосте: хост рисует `Drawer flush`, а экспоз
 * продукта — `DrawerContent` с шапкой карточки. Поля панели раскладка несёт
 * сама. С `dock` она поднимает слой шторки над экранной клавиатурой (NF-07.4),
 * как обычная шторка с полосой.
 */
export const DrawerContent: FC<PropsWithChildren<DrawerContentProps>> = ({
  title,
  heading,
  subtitle,
  overline,
  closeLabel,
  closeAriaLabel,
  onClose,
  actions,
  actionsStart,
  dock,
  titleId: titleIdProp,
  subtitleId: subtitleIdProp,
  className,
  children,
  ...rest
}) => {
  const inDrawerChrome = useContext(DrawerChromeContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const ownTitleId = useId();
  const ownSubtitleId = useId();
  const titleId = titleIdProp ?? ownTitleId;
  const subtitleId = subtitleIdProp ?? ownSubtitleId;
  /** См. `Drawer`: слот передан, только если в нём есть что рисовать. */
  const hasHeading = hasContent(heading);
  const view = resolveDrawerView({
    hasOverline: hasContent(overline),
    hasHeading,
    hasActions: hasContent(actions),
    hasActionsStart: hasContent(actionsStart),
    hasDock: hasContent(dock),
  });

  // Вне хрома `Drawer` (панель `flush`) слой над клавиатурой поднимает
  // раскладка: шторка вокруг о полосе не знает.
  useLayoutEffect(() => {
    if (inDrawerChrome || !view.showDock) {
      return;
    }
    const layer = rootRef.current?.closest<HTMLElement>(`.${drawerClassNames.layer}`) ?? null;
    return trackSheetKeyboardInset(layer);
  }, [inDrawerChrome, view.showDock]);

  /**
   * С overline «Закрыть ✕» встаёт в его ряд, а заголовок — под ряд на всю ширину
   * (прототип :1084–1099); без него — справа от колонки имени, как у шторки
   * «Организация» (:823). Кнопка одна, меняется только место.
   */
  const closeButton = (
    <button
      type="button"
      className={view.closeClassName}
      aria-label={closeAriaLabel}
      onClick={onClose}
    >
      {closeLabel} <span aria-hidden="true">✕</span>
    </button>
  );

  return (
    <div
      {...rest}
      ref={rootRef}
      className={[view.contentClassName, className].filter(Boolean).join(' ')}
    >
      <div className={view.headerClassName}>
        {view.showOverline ? (
          <div className={view.overlineClassName}>
            {overline}
            {closeButton}
          </div>
        ) : null}
        <div className={view.infoClassName}>
          {/* Не `heading ?? title`: `??` пропускает `false` и `''`, и заголовок
              пропал бы с экрана, оставшись только в имени панели.
              С полем в `heading` заголовок — `div` с ролью heading того же
              уровня, а не `h2`: у `h2` модель содержимого только фразовая, а
              поле правки несёт блочные узлы (корень InlineEdit, подсказка). */}
          {hasHeading ? (
            // biome-ignore lint/a11y/useSemanticElements: `h2` не может содержать блочное поле правки, роль и уровень те же
            <div id={titleId} className={view.titleClassName} role="heading" aria-level={2}>
              {heading}
            </div>
          ) : (
            <h2 id={titleId} className={view.titleClassName}>
              {title}
            </h2>
          )}
          {subtitle ? (
            <p id={subtitleId} className={view.subtitleClassName}>
              {subtitle}
            </p>
          ) : null}
        </div>
        {view.showOverline ? null : closeButton}
      </div>

      <div className={view.bodyClassName}>{children}</div>

      {/* Полоса над подвалом — вне прокрутки тела, как подвал (NF-07). */}
      {view.showDock ? <div className={view.dockClassName}>{dock}</div> : null}

      {/* Подвал — после тела и вне его прокрутки: прибит к низу панели.
          [левая группа][распорка][кнопки] — ряд прототипа (:1133–1138). */}
      {view.showActions ? (
        <div className={view.actionsClassName}>
          {view.showActionsStart ? (
            <>
              <div className={view.actionsStartClassName}>{actionsStart}</div>
              <span className={view.actionsSpacerClassName} />
            </>
          ) : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
};
