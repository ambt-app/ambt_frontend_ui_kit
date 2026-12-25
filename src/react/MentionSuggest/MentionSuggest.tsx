import { ChatIcon, OrganizationIcon, PageIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  groupMentionOptions,
  MENTION_GROUPED_VISIBLE_OPTIONS,
  MENTION_MAX_WIDTH,
  MENTION_PAGES_MAX_WIDTH,
  type MentionFieldRect,
  type MentionPlan,
  measureFixedOrigin,
  measureMentionLimit,
  measureMentionListLimit,
  measureMentionWidth,
  measureTextareaCaret,
  mentionSuggestClassNames,
  planMentionSuggest,
  raiseSelectDropdown,
  resolveMentionActiveIndex,
  resolveMentionCaretField,
  resolveMentionKey,
  resolveMentionOptionView,
  resolveMentionPanelStyle,
  resolveMentionSuggestView,
  resolveMentionVirtualField,
  resolveSelectDropdownTarget,
  splitMentionMatch,
} from '../../core';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { MentionOption, MentionSuggestProps, MentionVirtualAnchor } from './model/types';

const samePlan = (a: MentionPlan | null, b: MentionPlan): boolean =>
  a !== null &&
  a.left === b.left &&
  a.top === b.top &&
  a.bottom === b.bottom &&
  a.width === b.width &&
  a.maxWidth === b.maxWidth &&
  a.maxHeight === b.maxHeight;

/** Якорь без поля ввода: место «@» отдаёт редактор, а не номер символа. */
const isVirtualAnchor = (anchor: MentionSuggestProps['anchor']): anchor is MentionVirtualAnchor =>
  anchor !== null && 'getRect' in anchor;

/** Нажатие в панели фокус из поля не уводит: набор продолжается, клавиатура не прячется. */
const keepFieldFocus = (event: MouseEvent): void => {
  event.preventDefault();
};

/**
 * Подсказка упоминаний у каретки (K-14). Логика — в ядре
 * (`core/MentionSuggest`), здесь — разметка, портал и подписки.
 *
 * Фокус всё время в поле (`anchor`): подсказка — его всплывающий список по
 * APG. Пока она открыта, нажатия стрелок, Enter, Tab и Esc в поле достаются
 * ей (`resolveMentionKey`) и дальше не идут — ни к обработчикам поля
 * потребителя (⌘/Ctrl+Enter отправки модификатором и так не забирается), ни
 * к шторке, которую Esc иначе закрыл бы. Уход фокуса из поля просит закрыть.
 *
 * Виртуальный якорь `{ element, getRect }` — редактор оформленного текста
 * (ADR-067, решение 7): место «@» даёт `getRect`, а нажатия редактор передаёт
 * сам через ручку (`ref`, `onKeyDown`) — своего слушателя клавиш у такого
 * якоря нет.
 */
export const MentionSuggest: FC<MentionSuggestProps> = ({
  kind = 'people',
  query,
  note,
  open,
  anchor,
  anchorMode = 'field',
  caretIndex = 0,
  options,
  onSelect,
  onClose,
  status = 'ready',
  label = 'Mention',
  emptyText = 'No matches',
  emptyDescription,
  groups,
  fixedWidth = false,
  keysHint,
  errorText = 'Could not load the list',
  loadingText = 'Loading…',
  presentation = 'auto',
  sheetBottom,
  sheetField = null,
  className,
  id: idProp,
  ref,
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const listId = `${id}-list`;
  const optionId = (index: number): string => `${id}-option-${index}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const resolved = useSheetPresentation(presentation);
  const virtual = isVirtualAnchor(anchor) ? anchor : null;
  /** Узел с фокусом: поле ввода или `element` виртуального якоря. */
  const element: HTMLElement | null = isVirtualAnchor(anchor) ? anchor.element : anchor;
  /** Поле ввода, у которого подсказка встаёт под строкой каретки (NF-17.5). */
  const atCaret = virtual === null && anchorMode === 'caret';
  const shown = open && element !== null;
  /** Лист прижат к низу над панелью редактора (WK-14.6); `null` — над полем. */
  const dock = resolved === 'sheet' && sheetBottom !== undefined ? sheetBottom : null;
  const view = resolveMentionSuggestView({
    kind,
    presentation: resolved,
    status,
    count: options.length,
    hasKeys: Boolean(keysHint),
    docked: dock !== null,
    className,
  });
  /** Ширина панели от 768, когда она не по содержимому: `true` — предел вида, число — своя (вики, AMBT-702). */
  const fixedPx =
    fixedWidth === true
      ? kind === 'pages'
        ? MENTION_PAGES_MAX_WIDTH
        : MENTION_MAX_WIDTH
      : typeof fixedWidth === 'number' && fixedWidth > 0
        ? fixedWidth
        : null;
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const active = view.showList ? resolveMentionActiveIndex(options, activeValue) : -1;
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState<MentionPlan | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  /** Предел списка в пять строк, когда под ним сноска: прокручивается только список. */
  const [listLimit, setListLimit] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const withNote = view.showList && Boolean(note);
  /** Под списком сноска или строка клавиш: прокручивается список, а не вся панель. */
  const withFooter = withNote || view.showKeys;
  /** Сколько пунктов видно без прокрутки: с группами — кадр CH-8.1.1 целиком. */
  const visibleOptions = groups === undefined ? undefined : MENTION_GROUPED_VISIBLE_OPTIONS;
  /** Ширина панели по содержимому — прижим у правого края окна. */
  const [panelWidth, setPanelWidth] = useState<number | null>(null);

  /**
   * Свежие значения для слушателей поля: они вешаются на время открытия, а
   * выдача и обработчики потребителя новые на каждый набранный символ.
   */
  /**
   * Панель видна: у виртуального якоря место «@» найдено (`getRect` дал
   * прямоугольник). Пока его нет, панель скрыта — выбирать по невидимому
   * списку нельзя, и поле на него не ссылается. Путь поля ввода прежний: его
   * место есть всегда.
   */
  const placed = virtual === null || plan !== null;
  /** Лист без дока по рамке узла потребителя (ряд набора чата), а не по полю. */
  const byContainer = resolved === 'sheet' && dock === null && sheetField !== null;
  const latest = useRef({ shown, placed: false, options, active, count: 0, onSelect, onClose });
  latest.current = {
    shown,
    placed,
    options,
    active,
    count: view.showList ? options.length : 0,
    onSelect,
    onClose,
  };

  /**
   * Нажатие в поле, пока подсказка открыта: `true` — забрано, дальше не идёт.
   * Один разбор на оба якоря: у поля ввода его зовёт свой слушатель, у
   * виртуального — редактор через ручку.
   */
  const handleKey = useCallback((event: KeyboardEvent): boolean => {
    const current = latest.current;
    if (!current.shown) {
      return false;
    }
    const action = resolveMentionKey(event, { count: current.count, active: current.active });
    // Скрытая панель (место «@» не найдено) забирает только Esc: Enter остаётся
    // новой строкой, стрелки — кареткой.
    if (!action || (!current.placed && action.type !== 'close')) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    if (action.type === 'close') {
      current.onClose('escape');
      return true;
    }
    const option = current.options[action.index];
    if (option) {
      if (action.type === 'move') {
        setActiveValue(option.value);
      } else {
        current.onSelect(option);
      }
    }
    return true;
  }, []);

  useImperativeHandle(ref, () => ({ onKeyDown: handleKey }), [handleKey]);

  useLayoutEffect(() => {
    setPortalTarget(shown ? resolveSelectDropdownTarget(element) : null);
  }, [shown, element]);

  // Новое открытие — выбор с первого участника.
  useEffect(() => {
    if (!shown) {
      setActiveValue(null);
    }
  }, [shown]);

  /** Живой регион уже в документе — можно класть в него текст. */
  const [liveReady, setLiveReady] = useState(false);
  useEffect(() => {
    setLiveReady(shown && portalTarget !== null);
  }, [shown, portalTarget]);

  // Место панели: у каретки над полем (от 768) или над полем во всю ширину; с
  // `anchorMode="caret"` — под строкой каретки. Перемер — на ресайзе окна, на
  // сдвиге видимой области (клавиатура iOS), на прокрутке (и самого поля:
  // слушатель окна — в фазе захвата), на росте поля, а с `caret` — и на сдвиге
  // каретки без ввода (`selectionchange`). Виртуальный якорь
  // потребитель передаёт заново, когда место «@» сдвигается (подсказка TipTap —
  // на каждом `onUpdate`): новый якорь — новый замер.
  useLayoutEffect(() => {
    if (!shown || !portalTarget || !anchor || !element) {
      setPlan(null);
      return;
    }
    /** Поле для плана; `null` — «@» негде поставить. */
    const place = (): { field: MentionFieldRect; caretLeft: number } | null => {
      if (byContainer && sheetField) {
        // Лист чата: рамка ряда потребителя целиком, строка каретки не нужна (AMBT-707).
        const row = sheetField.getBoundingClientRect();
        return { field: row, caretLeft: 0 };
      }
      if (isVirtualAnchor(anchor)) {
        const caret = anchor.getRect();
        return caret ? resolveMentionVirtualField(element.getBoundingClientRect(), caret) : null;
      }
      const field = anchor.getBoundingClientRect();
      const caretLeft = resolved === 'sheet' ? 0 : measureTextareaCaret(anchor, caretIndex).left;
      if (atCaret) {
        // Строка — там, где каретка сейчас: набранное после «[[» могло
        // перенестись на следующую строку.
        const line = measureTextareaCaret(anchor, anchor.selectionStart ?? caretIndex);
        return resolveMentionCaretField(field, line, caretLeft);
      }
      return { field, caretLeft };
    };
    raiseSelectDropdown(panelRef.current);
    const measure = (): void => {
      // Видимая полоса — в координатах поля: начало `fixed` плюс сдвиг видимой
      // области, высота — её высота (до клавиатуры). Без `visualViewport` —
      // всё окно.
      const origin = measureFixedOrigin(panelRef.current);
      const area = window.visualViewport;
      const visibleTop = origin.y + (area?.offsetTop ?? 0);
      const visible = {
        top: visibleTop,
        bottom: visibleTop + (area?.height ?? window.innerHeight),
      };
      const at = place();
      if (!at) {
        setPlan(null);
        return;
      }
      const next = planMentionSuggest({
        ...at,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        presentation: resolved,
        visible,
        origin,
        panelWidth,
        maxWidth: fixedPx ?? (kind === 'pages' ? MENTION_PAGES_MAX_WIDTH : MENTION_MAX_WIDTH),
        fixedWidth: fixedPx !== null,
        // Редактор — под строкой «@» (WK-14.1): над ней заголовок и панель.
        // Описание задачи — под строкой каретки (NF-17.5). Поле комментария —
        // над полем, как прежде (K-14, NF-07.5).
        prefer: !byContainer && (isVirtualAnchor(anchor) || atCaret) ? 'bottom' : 'top',
        dock,
      });
      setPlan((previous) => (samePlan(previous, next) ? previous : next));
    };
    measure();
    const viewport = window.visualViewport;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    if (byContainer && sheetField) {
      observer?.observe(sheetField);
    }
    // Строка «под кареткой» — там, где каретка: стрелки и щелчок внутри запроса
    // переводят её на другую строку без ввода. `selectionchange` поля
    // всплывает до документа, а прежние движки шлют его только документу.
    const selection = atCaret ? document : null;
    // Набор после «@» переносит строку: номер «@» тот же, а место — другое.
    // Рамка поля при этом может не меняться, и наблюдатель молчал бы.
    element.addEventListener('input', measure);
    selection?.addEventListener('selectionchange', measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    viewport?.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    return () => {
      observer?.disconnect();
      element.removeEventListener('input', measure);
      selection?.removeEventListener('selectionchange', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      viewport?.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
    };
  }, [
    shown,
    portalTarget,
    anchor,
    element,
    caretIndex,
    resolved,
    panelWidth,
    dock,
    kind,
    atCaret,
    fixedPx,
    byContainer,
    sheetField,
  ]);

  // Предел высоты — пять строк, и ширина по содержимому для прижима у края окна;
  // меряются по отрисованной выдаче. Текст строки состояния приходит коммитом
  // позже (`liveReady`) — по нему ширина перемеряется, иначе у правого края
  // панель прижалась бы по пустой плашке.
  // biome-ignore lint/correctness/useExhaustiveDependencies: выдача, состояние и текст статуса в теле не читаются, но меняют строки, по которым мерим
  useLayoutEffect(() => {
    // Прижатый лист (WK-14.6) мерится как меню «/»: до половины окна и видимой
    // полосы (план), без предела в пять строк — иначе на высоком телефоне он
    // так и не дорастал бы до своей высоты (ревью #113).
    // Со сноской («первые 20», K-44) прокручивается список, а не панель:
    // иначе сноска уходила бы за край прокрутки, и сигнала «уточните запрос»
    // не было бы видно. У панели список держит пять строк; у листа — без
    // потолка, сжимается внутри его высоты (ревью #113, #126). Предел панели по
    // месту (план) сжимает всё целиком.
    const rowsLimited = shown && dock === null;
    setLimit(
      rowsLimited && !withFooter ? measureMentionLimit(panelRef.current, visibleOptions) : null,
    );
    setListLimit(
      rowsLimited && withFooter ? measureMentionListLimit(listRef.current, visibleOptions) : null,
    );
    setPanelWidth(shown ? measureMentionWidth(panelRef.current) : null);
  }, [shown, options, status, plan, liveReady, dock, withFooter, visibleOptions]);

  // Активная строка — в видимой части списка.
  useLayoutEffect(() => {
    if (!shown || active < 0) {
      return;
    }
    const row = panelRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(active))}`);
    if (row && typeof row.scrollIntoView === 'function') {
      row.scrollIntoView({ block: 'nearest' });
    }
  });

  // Поле — всплывающий список по APG: связь со списком и активная строка.
  // Прежние значения потребителя возвращаются на закрытии. Скрытая панель
  // (виртуальный якорь без места «@») — без связи: скринридер не назовёт
  // строку, которой не видно и которую не выбрать.
  const linked = shown && placed;
  useLayoutEffect(() => {
    if (!linked || !element) {
      return;
    }
    const previous = {
      controls: element.getAttribute('aria-controls'),
      autocomplete: element.getAttribute('aria-autocomplete'),
    };
    element.setAttribute('aria-controls', listId);
    element.setAttribute('aria-autocomplete', 'list');
    return () => {
      for (const [name, value] of [
        ['aria-controls', previous.controls],
        ['aria-autocomplete', previous.autocomplete],
      ] as const) {
        if (value === null) {
          element.removeAttribute(name);
        } else {
          element.setAttribute(name, value);
        }
      }
      element.removeAttribute('aria-activedescendant');
    };
  }, [linked, element, listId]);

  useLayoutEffect(() => {
    if (!linked || !element) {
      return;
    }
    if (active >= 0) {
      element.setAttribute('aria-activedescendant', `${id}-option-${active}`);
    } else {
      element.removeAttribute('aria-activedescendant');
    }
  }, [linked, element, active, id]);

  // Клавиатура поля. Слушатель на самом поле: нативный, он успевает раньше
  // обработчиков React у потребителя, и забранное нажатие до них не доходит.
  // У виртуального якоря слушателя нет — нажатия приходят через ручку.
  const listensKeys = shown && !virtual;
  useEffect(() => {
    if (!listensKeys || !element) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      handleKey(event);
    };
    element.addEventListener('keydown', onKeyDown);
    return () => {
      element.removeEventListener('keydown', onKeyDown);
    };
  }, [listensKeys, element, handleKey]);

  useEffect(() => {
    if (!shown || !element) {
      return;
    }
    const onBlur = (): void => {
      latest.current.onClose('blur');
    };
    element.addEventListener('blur', onBlur);
    return () => {
      element.removeEventListener('blur', onBlur);
    };
  }, [shown, element]);

  if (!shown || !portalTarget) {
    return null;
  }

  const statusText =
    view.statusKind === 'loading'
      ? loadingText
      : view.statusKind === 'error'
        ? errorText
        : view.statusKind === 'empty'
          ? emptyText
          : null;
  /**
   * Что читает живой регион: строку состояния или сноску «первые 20» (K-44) —
   * сигнал уточнить запрос появляется вместе с выдачей, а фокус в поле, и без
   * региона скринридер его не услышал бы.
   */
  const liveText = statusText ?? (withNote ? note : null);
  /** Пустая выдача с пояснением (CH-8.1.3): заголовок и строка под ним. */
  const richEmpty = view.statusKind === 'empty' && Boolean(emptyDescription);

  /** Строка подсказки: человек, отдел или @канал (`MentionOption.kind`). */
  const renderOption = (option: MentionOption, index: number): ReactNode => {
    const optionView = resolveMentionOptionView({
      active: index === active,
      hasHint: Boolean(option.hint),
      hasMeta: Boolean(option.meta),
      kind: option.kind,
    });

    const parts = kind === 'pages' ? splitMentionMatch(option.label, query) : null;
    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: строка в фокус не встаёт — фокус в поле, активную строку называет `aria-activedescendant`, выбирают Enter и Tab в поле (APG)
      <div
        key={`${option.kind ?? 'person'}:${option.value}`}
        id={optionId(index)}
        role="option"
        aria-selected={index === active}
        className={optionView.className}
        onMouseMove={() => setActiveValue(option.value)}
        onClick={() => onSelect(option)}
      >
        {parts ? (
          <span className={optionView.iconClassName} aria-hidden="true">
            <PageIcon width={14} height={14} />
          </span>
        ) : optionView.isGroup ? (
          <span className={optionView.plateClassName} aria-hidden="true">
            {option.kind === 'channel' ? (
              <ChatIcon width={15} height={15} />
            ) : (
              <OrganizationIcon width={15} height={15} />
            )}
          </span>
        ) : (
          <Avatar size={dock === null ? 26 : 28} src={option.avatarSrc} aria-hidden="true">
            {option.initials}
          </Avatar>
        )}
        <span className={optionView.textClassName}>
          {(() => {
            const label = (
              <span className={optionView.labelClassName}>
                {parts ? (
                  <>
                    {parts.before}
                    {parts.match ? (
                      <mark className={mentionSuggestClassNames.mark}>{parts.match}</mark>
                    ) : null}
                    {parts.after}
                  </>
                ) : (
                  option.label
                )}
              </span>
            );
            // Бейдж «Гость» сразу за именем (NF-33.4); без него разметка прежняя.
            return option.badge ? (
              <span className={mentionSuggestClassNames.line}>
                {label}
                <Badge status="neutral">{option.badge}</Badge>
              </span>
            ) : (
              label
            );
          })()}
          {optionView.showHint ? (
            <span className={optionView.hintClassName}>{option.hint}</span>
          ) : null}
        </span>
        {parts && optionView.showMeta ? (
          <span className={optionView.metaClassName}>{option.meta}</span>
        ) : null}
      </div>
    );
  };

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: нажатие только удерживает фокус в поле, своего действия у панели нет
    <div
      ref={panelRef}
      id={id}
      className={view.rootClassName}
      style={resolveMentionPanelStyle(plan, limit)}
      onMouseDown={keepFieldFocus}
    >
      {/* Список есть всегда — на него ссылается `aria-controls` поля; пустой —
          когда вместо выдачи строка состояния. */}
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        className={
          withFooter
            ? `${view.listClassName} ${mentionSuggestClassNames.listScroll}`
            : view.listClassName
        }
        style={listLimit === null ? undefined : { maxHeight: `${listLimit}px` }}
      >
        {view.showList
          ? groups === undefined
            ? options.map(renderOption)
            : groupMentionOptions(options, groups).map((run) => {
                const first = run.items[0];
                if (run.label === null || !first) {
                  return run.items.map(({ option, index }) => renderOption(option, index));
                }
                const captionId = `${id}-group-${first.index}`;
                return (
                  // biome-ignore lint/a11y/useSemanticElements: <fieldset> в listbox — не вариант: у него своя рамка и роль, группа нужна только ради имени «Люди / Отделы / Все»
                  <div
                    key={`${run.kind}:${first.option.value}`}
                    role="group"
                    aria-labelledby={captionId}
                  >
                    <span id={captionId} className={mentionSuggestClassNames.group}>
                      {run.label}
                    </span>
                    {run.items.map(({ option, index }) => renderOption(option, index))}
                  </div>
                );
              })
          : null}
      </div>
      {/* Скелет загрузки подсказки страниц (NF-17.8): три строки иконка и две
          полосы. Подпись загрузки остаётся в живом регионе ниже. */}
      {kind === 'pages' && view.statusKind === 'loading' ? (
        <div aria-hidden="true">
          {[0, 1, 2].map((row) => (
            <div key={row} className={mentionSuggestClassNames.skeleton}>
              <span className={mentionSuggestClassNames.skeletonIcon} />
              <span className={mentionSuggestClassNames.skeletonText}>
                <span className={mentionSuggestClassNames.skeletonBar} />
                <span className={mentionSuggestClassNames.skeletonBar} />
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {/* Сноску на экране читает живой регион ниже: здесь она дважды не звучит. */}
      {withNote ? (
        <div className={mentionSuggestClassNames.note} aria-hidden="true">
          {note}
        </div>
      ) : null}
      {/* Строка состояния — живой регион, смонтированный заранее: текст,
          появившийся вместе с узлом, скринридеры часто не читают. Поэтому узел
          есть всегда, а текст в него приходит следующим коммитом после
          открытия (`liveReady`). Без текста у узла нет полей. Сноска и
          подпись загрузки страниц на экране свои (сноска, скелет) — в регионе
          они только для скринридера. */}
      <div
        role="status"
        className={
          liveReady && liveText
            ? statusText === null || (kind === 'pages' && view.statusKind === 'loading')
              ? mentionSuggestClassNames.statusHidden
              : richEmpty
                ? `${view.statusClassName} ${mentionSuggestClassNames.statusRich}`
                : view.statusClassName
            : undefined
        }
      >
        {liveReady ? (
          richEmpty ? (
            <>
              <span className={mentionSuggestClassNames.statusTitle}>{emptyText}</span>
              <span>{emptyDescription}</span>
            </>
          ) : (
            liveText
          )
        ) : null}
      </div>
      {/* Строка клавиш — подсказка для глаз: скринридер получает связь поля со списком (APG). */}
      {view.showKeys ? (
        <div className={view.keysClassName} aria-hidden="true">
          {keysHint}
        </div>
      ) : null}
    </div>,
    portalTarget,
  );
};
