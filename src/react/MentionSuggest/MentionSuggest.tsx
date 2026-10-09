import {
  type FC,
  type MouseEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  type MentionPlan,
  measureFixedOrigin,
  measureMentionLimit,
  measureMentionWidth,
  measureTextareaCaret,
  planMentionSuggest,
  raiseSelectDropdown,
  resolveMentionActiveIndex,
  resolveMentionKey,
  resolveMentionOptionView,
  resolveMentionPanelStyle,
  resolveMentionSuggestView,
  resolveSelectDropdownTarget,
} from '../../core';
import { Avatar } from '../Avatar';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { MentionSuggestProps } from './model/types';

const samePlan = (a: MentionPlan | null, b: MentionPlan): boolean =>
  a !== null &&
  a.left === b.left &&
  a.top === b.top &&
  a.bottom === b.bottom &&
  a.width === b.width &&
  a.maxWidth === b.maxWidth &&
  a.maxHeight === b.maxHeight;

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
 */
export const MentionSuggest: FC<MentionSuggestProps> = ({
  open,
  anchor,
  caretIndex,
  options,
  onSelect,
  onClose,
  status = 'ready',
  label = 'Mention',
  emptyText = 'No matches',
  errorText = 'Could not load the list',
  loadingText = 'Loading…',
  presentation = 'auto',
  className,
  id: idProp,
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const listId = `${id}-list`;
  const optionId = (index: number): string => `${id}-option-${index}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const resolved = useSheetPresentation(presentation);
  const shown = open && anchor !== null;
  const view = resolveMentionSuggestView({
    presentation: resolved,
    status,
    count: options.length,
    className,
  });
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const active = view.showList ? resolveMentionActiveIndex(options, activeValue) : -1;
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState<MentionPlan | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  /** Ширина панели по содержимому — прижим у правого края окна. */
  const [panelWidth, setPanelWidth] = useState<number | null>(null);

  /**
   * Свежие значения для слушателей поля: они вешаются на время открытия, а
   * выдача и обработчики потребителя новые на каждый набранный символ.
   */
  const latest = useRef({ options, active, count: 0, onSelect, onClose });
  latest.current = {
    options,
    active,
    count: view.showList ? options.length : 0,
    onSelect,
    onClose,
  };

  useLayoutEffect(() => {
    setPortalTarget(shown ? resolveSelectDropdownTarget(anchor) : null);
  }, [shown, anchor]);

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

  // Место панели: у каретки над полем (от 768) или над полем во всю ширину.
  // Перемер — на ресайзе окна, на сдвиге видимой области (клавиатура iOS), на
  // прокрутке и на росте самого поля.
  useLayoutEffect(() => {
    if (!shown || !portalTarget || !anchor) {
      setPlan(null);
      return;
    }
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
      const next = planMentionSuggest({
        field: anchor.getBoundingClientRect(),
        caretLeft: resolved === 'sheet' ? 0 : measureTextareaCaret(anchor, caretIndex).left,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        presentation: resolved,
        visible,
        origin,
        panelWidth,
      });
      setPlan((previous) => (samePlan(previous, next) ? previous : next));
    };
    measure();
    const viewport = window.visualViewport;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(anchor);
    // Набор после «@» переносит строку: номер «@» тот же, а место — другое.
    // Рамка поля при этом может не меняться, и наблюдатель молчал бы.
    anchor.addEventListener('input', measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    viewport?.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    return () => {
      observer?.disconnect();
      anchor.removeEventListener('input', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      viewport?.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
    };
  }, [shown, portalTarget, anchor, caretIndex, resolved, panelWidth]);

  // Предел высоты — пять строк, и ширина по содержимому для прижима у края окна;
  // меряются по отрисованной выдаче. Текст строки состояния приходит коммитом
  // позже (`liveReady`) — по нему ширина перемеряется, иначе у правого края
  // панель прижалась бы по пустой плашке.
  // biome-ignore lint/correctness/useExhaustiveDependencies: выдача, состояние и текст статуса в теле не читаются, но меняют строки, по которым мерим
  useLayoutEffect(() => {
    setLimit(shown ? measureMentionLimit(panelRef.current) : null);
    setPanelWidth(shown ? measureMentionWidth(panelRef.current) : null);
  }, [shown, options, status, plan, liveReady]);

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
  // Прежние значения потребителя возвращаются на закрытии.
  useLayoutEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    const previous = {
      controls: anchor.getAttribute('aria-controls'),
      autocomplete: anchor.getAttribute('aria-autocomplete'),
    };
    anchor.setAttribute('aria-controls', listId);
    anchor.setAttribute('aria-autocomplete', 'list');
    return () => {
      for (const [name, value] of [
        ['aria-controls', previous.controls],
        ['aria-autocomplete', previous.autocomplete],
      ] as const) {
        if (value === null) {
          anchor.removeAttribute(name);
        } else {
          anchor.setAttribute(name, value);
        }
      }
      anchor.removeAttribute('aria-activedescendant');
    };
  }, [shown, anchor, listId]);

  useLayoutEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    if (active >= 0) {
      anchor.setAttribute('aria-activedescendant', `${id}-option-${active}`);
    } else {
      anchor.removeAttribute('aria-activedescendant');
    }
  }, [shown, anchor, active, id]);

  // Клавиатура поля. Слушатель на самом поле: нативный, он успевает раньше
  // обработчиков React у потребителя, и забранное нажатие до них не доходит.
  useEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      const current = latest.current;
      const action = resolveMentionKey(event, { count: current.count, active: current.active });
      if (!action) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (action.type === 'close') {
        current.onClose('escape');
        return;
      }
      const option = current.options[action.index];
      if (!option) {
        return;
      }
      if (action.type === 'move') {
        setActiveValue(option.value);
      } else {
        current.onSelect(option);
      }
    };
    const onBlur = (): void => {
      latest.current.onClose('blur');
    };
    const field: HTMLElement = anchor;
    field.addEventListener('keydown', onKeyDown);
    field.addEventListener('blur', onBlur);
    return () => {
      field.removeEventListener('keydown', onKeyDown);
      field.removeEventListener('blur', onBlur);
    };
  }, [shown, anchor]);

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
      <div id={listId} role="listbox" aria-label={label} className={view.listClassName}>
        {view.showList
          ? options.map((option, index) => {
              const optionView = resolveMentionOptionView({
                active: index === active,
                hasHint: Boolean(option.hint),
              });
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: строка в фокус не встаёт — фокус в поле, активную строку называет `aria-activedescendant`, выбирают Enter и Tab в поле (APG)
                <div
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === active}
                  className={optionView.className}
                  onMouseMove={() => setActiveValue(option.value)}
                  onClick={() => onSelect(option)}
                >
                  <Avatar size={26} aria-hidden="true">
                    {option.initials}
                  </Avatar>
                  <span className={optionView.textClassName}>
                    <span className={optionView.labelClassName}>{option.label}</span>
                    {optionView.showHint ? (
                      <span className={optionView.hintClassName}>{option.hint}</span>
                    ) : null}
                  </span>
                </div>
              );
            })
          : null}
      </div>
      {/* Строка состояния — живой регион, смонтированный заранее: текст,
          появившийся вместе с узлом, скринридеры часто не читают. Поэтому узел
          есть всегда, а текст в него приходит следующим коммитом после
          открытия (`liveReady`). Без текста у узла нет полей. */}
      <div role="status" className={liveReady && statusText ? view.statusClassName : undefined}>
        {liveReady ? statusText : null}
      </div>
    </div>,
    portalTarget,
  );
};
