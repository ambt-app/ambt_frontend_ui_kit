import { POPOVER_GAP, POPOVER_VIEWPORT_MARGIN } from '../Popover/logic';
import type { TextCaretPosition } from './caret';
import { mentionSuggestClassNames } from './classNames';
import type {
  MentionFieldRect,
  MentionGroupLabels,
  MentionKeyAction,
  MentionKeyInput,
  MentionOption,
  MentionOptionRun,
  MentionOptionView,
  MentionPanelStyle,
  MentionPlan,
  MentionPlanInput,
  MentionSuggestView,
  MentionSuggestViewInput,
} from './model/types';

/**
 * Подсказка упоминаний у каретки (K-14, NF-07.5, NF-07.15…07.17; ADR-064).
 *
 * Список участников по «@» в поле комментария: плашка 26, «И. Фамилия», почта
 * второй строкой. Фокус остаётся в поле: стрелки ведут выбор, Enter и Tab
 * выбирают, Esc закрывает (APG, combobox с `aria-activedescendant`). Разбор
 * «@», фильтр по набранному и формат упоминания — у потребителя: кит не знает,
 * что такое `@[uuid]`, и тем же списком воспользуется вики.
 */

/** Наибольшая ширина панели — 340 (NF-07.5, `max-width:340px`). */
export const MENTION_MAX_WIDTH = 340;

/**
 * Панель «@» вики — ровно 290 (WikiEditBits, `width:290px` во всех состояниях: список, «никого не
 * нашли», «не загрузился»; AMBT-702). Меню «/» там же — 300.
 */
export const MENTION_WIKI_WIDTH = 290;

/** Подсказка страниц шире — название и пространство (K-44, `max-width:380px`). */
export const MENTION_PAGES_MAX_WIDTH = 380;

/**
 * Пунктов на высоту панели, дальше список прокручивается: тот же предел, что у
 * списка `Select` (`measureSelectDropdown`). Над полем комментария иначе вся
 * организация накрыла бы ленту целиком.
 */
export const MENTION_VISIBLE_OPTIONS = 5;

/**
 * Пунктов на высоту панели с группами «Люди / Отделы / Все» (CH-8.1.1): кадр показывает четырёх людей,
 * два отдела и «@канал» целиком — семь, без прокрутки; «@канал» стоит последним и при пяти строках
 * уезжал бы за край. Заголовки групп в счёт не идут, но входят в высоту. Выше — прокрутка, а по месту
 * панель всё равно ограничивает план (`maxHeight`).
 */
export const MENTION_GROUPED_VISIBLE_OPTIONS = 7;

/**
 * Места над полем меньше этого — подсказка встаёт под ним: две строки
 * подсказки и поле 4 (NF-07.5, строка 44 на таче).
 */
const MENTION_MIN_HEIGHT = 96;

export const resolveMentionSuggestView = ({
  kind = 'people',
  presentation = 'panel',
  status = 'ready',
  count,
  hasKeys = false,
  docked = false,
  className,
}: MentionSuggestViewInput): MentionSuggestView => {
  const isSheet = presentation === 'sheet';
  const statusKind =
    status === 'loading' ? 'loading' : status === 'error' ? 'error' : count === 0 ? 'empty' : null;
  return {
    rootClassName: [
      mentionSuggestClassNames.root,
      isSheet ? mentionSuggestClassNames.rootSheet : undefined,
      isSheet && docked ? mentionSuggestClassNames.rootDocked : undefined,
      kind === 'pages' ? mentionSuggestClassNames.rootPages : undefined,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    listClassName: mentionSuggestClassNames.list,
    statusClassName: mentionSuggestClassNames.status,
    showList: statusKind === null,
    showKeys: hasKeys && !isSheet && statusKind === null,
    keysClassName: mentionSuggestClassNames.keys,
    statusKind,
    isSheet,
  };
};

export const resolveMentionOptionView = ({
  active,
  hasHint,
  hasMeta = false,
  kind = 'person',
}: {
  active: boolean;
  hasHint: boolean;
  hasMeta?: boolean;
  kind?: MentionOption['kind'];
}): MentionOptionView => ({
  isGroup: kind !== 'person',
  plateClassName: mentionSuggestClassNames.plate,
  className: [mentionSuggestClassNames.option, active && mentionSuggestClassNames.optionActive]
    .filter(Boolean)
    .join(' '),
  textClassName: mentionSuggestClassNames.text,
  labelClassName: mentionSuggestClassNames.label,
  // Почта человека — моно в одну строку; пояснение отдела и @канал — обычным шрифтом, переносится.
  hintClassName:
    kind === 'person' ? mentionSuggestClassNames.hint : mentionSuggestClassNames.description,
  showHint: hasHint,
  iconClassName: mentionSuggestClassNames.icon,
  metaClassName: mentionSuggestClassNames.meta,
  showMeta: hasMeta,
});

/**
 * Пункты подряд по виду — группы подсказки «@» (CH-8.1.1): «Люди», «Отделы», «Все». Порядок задаёт
 * потребитель, кит ничего не переставляет: заголовок встаёт перед каждой полосой пунктов одного
 * вида, и только если для вида есть подпись. `labels` не передан — заголовков нет вовсе (запрос,
 * ЛС и группа ЛС — плоский список, CH-8.1.2, 8.5). `index` — место пункта в выдаче целиком:
 * по нему ведут выбор и `aria-activedescendant`.
 */
export const groupMentionOptions = (
  options: readonly MentionOption[],
  labels?: MentionGroupLabels,
): MentionOptionRun[] => {
  const runs: MentionOptionRun[] = [];
  options.forEach((option, index) => {
    const kind = option.kind ?? 'person';
    const last = runs.at(-1);
    if (last && last.kind === kind) {
      last.items.push({ option, index });
    } else {
      runs.push({ kind, label: labels?.[kind] ?? null, items: [{ option, index }] });
    }
  });
  return runs;
};

/**
 * Куски названия для подсветки совпадения (K-44): первое вхождение набранного
 * без учёта регистра. Нет запроса или совпадения — один кусок без подсветки.
 */
export const splitMentionMatch = (
  label: string,
  query: string | undefined,
): { before: string; match: string; after: string } => {
  const needle = foldCase(query?.trim() ?? '').folded;
  if (!needle) {
    return { before: label, match: '', after: '' };
  }
  const { folded, bounds } = foldCase(label);
  const at = folded.indexOf(needle);
  if (at < 0) {
    return { before: label, match: '', after: '' };
  }
  // Индекс найден в сложенной строке, а резать надо исходную: у «İ» нижний
  // регистр на единицу длиннее, и прямой срез сдвигал подсветку и рвал
  // суррогатные пары. Границы берутся у исходных символов, на которые
  // пришлись первая и последняя единицы совпадения.
  const start = bounds[at]?.start ?? 0;
  const end = bounds[at + needle.length - 1]?.end ?? label.length;
  return {
    before: label.slice(0, start),
    match: label.slice(start, end),
    after: label.slice(end),
  };
};

/**
 * Нижний регистр по символам (кодовым точкам) с картой: для каждой единицы
 * сложенной строки — границы исходного символа, из которого она вышла.
 */
const foldCase = (text: string): { folded: string; bounds: { start: number; end: number }[] } => {
  let folded = '';
  const bounds: { start: number; end: number }[] = [];
  let index = 0;
  for (const char of text) {
    const lower = char.toLocaleLowerCase();
    const range = { start: index, end: index + char.length };
    for (let unit = 0; unit < lower.length; unit += 1) {
      bounds.push(range);
    }
    folded += lower;
    index += char.length;
  }
  return { folded, bounds };
};

/**
 * Активный пункт после смены выдачи: тот же участник, если он остался, иначе
 * первый. Набор следующей буквы не должен перескакивать выбор на чужого, а
 * пустая выдача — `-1`.
 */
export const resolveMentionActiveIndex = (
  options: readonly MentionOption[],
  activeValue: string | null,
): number => {
  if (options.length === 0) {
    return -1;
  }
  const kept = activeValue === null ? -1 : options.findIndex((o) => o.value === activeValue);
  return kept >= 0 ? kept : 0;
};

/**
 * Что делает нажатие в поле, пока подсказка открыта. `null` — нажатие не её:
 * поле получает его как обычно (набор, Shift+Enter, ⌘/Ctrl+Enter — отправка).
 *
 * Стрелки ходят по кругу. Enter и Tab выбирают активного — только без
 * модификаторов и только когда выбирать есть из кого: у пустой выдачи Enter —
 * новая строка, Tab — уход из поля. Esc закрывает всегда.
 */
export const resolveMentionKey = (
  { key, shiftKey, altKey, ctrlKey, metaKey, isComposing }: MentionKeyInput,
  { count, active }: { count: number; active: number },
): MentionKeyAction | null => {
  if (isComposing) {
    return null;
  }
  if (key === 'Escape') {
    return { type: 'close' };
  }
  if (count === 0 || altKey || ctrlKey || metaKey) {
    return null;
  }
  if (key === 'ArrowDown') {
    return { type: 'move', index: active < 0 ? 0 : (active + 1) % count };
  }
  if (key === 'ArrowUp') {
    return { type: 'move', index: active <= 0 ? count - 1 : active - 1 };
  }
  if ((key === 'Enter' || key === 'Tab') && !shiftKey) {
    return { type: 'select', index: active < 0 ? 0 : active };
  }
  return null;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Где стоит подсказка.
 *
 * От 768 — у каретки: левый край панели под «@», над полем с зазором поповера
 * (6, `POPOVER_GAP`), ширина по содержимому до 340 (с `fixedWidth` — ровно 340 у чата, 290 у вики), к краю окна не ближе 12.
 * Ниже 768 — над полем во всю его ширину (NF-07.5): палец и экранная клавиатура,
 * а каретка там не прицел. Мало места над полем — под ним. У редактора
 * (`prefer: 'bottom'`, WK-14.1) наоборот: под строкой «@», а над ней — только
 * если снизу тесно.
 *
 * Лист редактора на 375 (`dock`, WK-14.6) — во всю ширину окна, прижат к низу
 * над сокращённой панелью и клавиатурой, как меню «/»; высота — до половины
 * окна, дальше список прокручивается.
 */
export const planMentionSuggest = ({
  field,
  caretLeft,
  viewport,
  presentation,
  visible = { top: 0, bottom: viewport.height },
  origin = { x: 0, y: 0 },
  panelWidth = null,
  prefer = 'top',
  dock = null,
  maxWidth: maxWidthInput = MENTION_MAX_WIDTH,
  fixedWidth = false,
}: MentionPlanInput): MentionPlan => {
  if (presentation === 'sheet' && dock !== null) {
    // Над листом — только видимая полоса: iOS сдвигает видимую область вниз
    // (`visualViewport.offsetTop`), и эта полоса сверху — не место под список.
    // Без вычета верхние строки, вместе с активной, уходили за край экрана.
    //
    // `dock` уже в координатах `position: fixed`: это отступ от низа окна
    // раскладки (клавиатура `useKeyboardInset` + панель), как `bottom` у меню
    // «/». `origin` переводит в fixed только то, что мерено в клиентских
    // координатах (прямоугольник поля), — прибавь его к `dock`, и лист уехал бы
    // на сдвиг дважды. `visible.top - origin.y` — сам сдвиг, в тех же единицах.
    const hiddenAbove = Math.max(visible.top - origin.y, 0);
    return {
      left: 0 - origin.x,
      width: viewport.width,
      maxWidth: null,
      top: null,
      bottom: dock,
      maxHeight: Math.max(
        Math.min(
          viewport.height / 2,
          viewport.height - dock - hiddenAbove - POPOVER_VIEWPORT_MARGIN,
        ),
        0,
      ),
      placement: 'top',
    };
  }
  // Место над полем и под ним — внутри видимой полосы, в координатах поля.
  // Стили панели — в координатах `position: fixed`: сдвиг на начало их
  // координат (`origin`) делает план верным, от какого бы окна ни считал
  // движок прямоугольник поля.
  const margin = POPOVER_VIEWPORT_MARGIN;
  const above = field.top - POPOVER_GAP - margin - visible.top;
  const below = visible.bottom - field.bottom - POPOVER_GAP - margin;
  const placement =
    prefer === 'bottom'
      ? below >= MENTION_MIN_HEIGHT || below >= above
        ? 'bottom'
        : 'top'
      : above >= MENTION_MIN_HEIGHT || above >= below
        ? 'top'
        : 'bottom';
  const vertical = {
    bottom: placement === 'top' ? viewport.height - (field.top - origin.y) + POPOVER_GAP : null,
    top: placement === 'bottom' ? field.bottom - origin.y + POPOVER_GAP : null,
    maxHeight: Math.max(placement === 'top' ? above : below, 0),
    placement,
  } as const;

  if (presentation === 'sheet') {
    return { left: field.left - origin.x, width: field.width, maxWidth: null, ...vertical };
  }
  const maxWidth = Math.min(maxWidthInput, Math.max(viewport.width - margin * 2, 0));
  // Фиксированная панель — ровно `maxWidth` (в окне уже — по окну), а не по содержимому.
  const width =
    !fixedWidth && panelWidth && panelWidth > 0 ? Math.min(panelWidth, maxWidth) : maxWidth;
  return {
    left: clamp(field.left + caretLeft, margin, viewport.width - margin - width) - origin.x,
    width: fixedWidth ? maxWidth : null,
    maxWidth,
    ...vertical,
  };
};

/**
 * Поле для плана у виртуального якоря — редактора оформленного текста (ADR-067,
 * решение 7): `element` — узел с фокусом и набором, `caret` — прямоугольник «@»
 * с набранным (`clientRect()` подсказки TipTap).
 *
 * Над полем и под ним считается от строки каретки, а не от всего узла: редактор
 * бывает длиннее окна, и «над полем» уехало бы вместе с началом документа. Лист
 * (ниже 768) — во всю ширину узла, панель — левым краем под «@».
 */
export const resolveMentionVirtualField = (
  element: MentionFieldRect,
  caret: MentionFieldRect,
): { field: MentionFieldRect; caretLeft: number } => ({
  field: { left: element.left, top: caret.top, bottom: caret.bottom, width: element.width },
  caretLeft: caret.left - element.left,
});

/**
 * Поле для плана подсказки «под кареткой» (`anchorMode: 'caret'`, NF-17.5…17.11):
 * над полем и под ним — от строки каретки, а не от всей рамки. Описание задачи
 * растёт до 600: от рамки панель встала бы на шапку шторки или далеко от
 * каретки, а в кадре она под строкой курсора.
 *
 * `field` — рамка поля в координатах окна, `line` — строка каретки от рамки
 * (`measureTextareaCaret` по `selectionStart`), `caretLeft` — «@» или «[[» от
 * левого края поля. Строка, прокрученная за край поля, прижимается к краю:
 * панель не уходит из поля вслед за невидимой строкой.
 */
export const resolveMentionCaretField = (
  field: MentionFieldRect,
  line: TextCaretPosition,
  caretLeft: number,
): { field: MentionFieldRect; caretLeft: number } => {
  const top = field.top + line.top;
  return {
    field: {
      left: field.left,
      top: clamp(top, field.top, field.bottom),
      bottom: clamp(top + line.height, field.top, field.bottom),
      width: field.width,
    },
    caretLeft: clamp(caretLeft, 0, field.width),
  };
};

/** План — в инлайн-стиль. Без плана панель вставлена, но не видна: ей нечем встать. */
export const resolveMentionPanelStyle = (
  plan: MentionPlan | null,
  limit: number | null = null,
): MentionPanelStyle => {
  if (!plan) {
    return { visibility: 'hidden' };
  }
  const maxHeight = limit === null ? plan.maxHeight : Math.min(plan.maxHeight, limit);
  return {
    left: `${plan.left}px`,
    ...(plan.top === null ? {} : { top: `${plan.top}px` }),
    ...(plan.bottom === null ? {} : { bottom: `${plan.bottom}px` }),
    ...(plan.width === null ? {} : { width: `${plan.width}px` }),
    ...(plan.maxWidth === null ? {} : { maxWidth: `${plan.maxWidth}px` }),
    maxHeight: `${maxHeight}px`,
  };
};

/**
 * Высота панели под пять пунктов (`MENTION_VISIBLE_OPTIONS`): от верха панели
 * до низа пятого пункта плюс нижнее поле и рамка. Пунктов меньше — предела нет,
 * панель по содержимому. Без раскладки (jsdom) — тоже нет. `visible` — сколько пунктов видно:
 * пять, с группами — `MENTION_GROUPED_VISIBLE_OPTIONS`.
 */
export const measureMentionLimit = (
  panel: HTMLElement | null,
  visible: number = MENTION_VISIBLE_OPTIONS,
): number | null => {
  const rows = panel?.querySelectorAll<HTMLElement>('[role="option"]');
  if (!panel || !rows || rows.length <= visible) {
    return null;
  }
  const last = rows[visible - 1] as HTMLElement;
  const style = getComputedStyle(panel);
  const bottom =
    (Number.parseFloat(style.paddingBottom) || 0) +
    (Number.parseFloat(style.borderBottomWidth) || 0);
  const reach =
    last.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + panel.scrollTop;
  return reach > 0 ? Math.ceil(reach + bottom) : null;
};

/**
 * Высота списка под пять пунктов — когда под списком сноска (K-44, «первые
 * 20»): прокручивается только список, сноска видна под ним. От верха списка до
 * низа пятого пункта; пунктов меньше или нет раскладки (jsdom) — предела нет. То же, когда под
 * списком строка клавиш (CH-8.1.1): она остаётся на виду, прокручивается список.
 */
export const measureMentionListLimit = (
  list: HTMLElement | null,
  visible: number = MENTION_VISIBLE_OPTIONS,
): number | null => {
  const rows = list?.querySelectorAll<HTMLElement>('[role="option"]');
  if (!list || !rows || rows.length <= visible) {
    return null;
  }
  const last = rows[visible - 1] as HTMLElement;
  const reach =
    last.getBoundingClientRect().bottom - list.getBoundingClientRect().top + list.scrollTop;
  return reach > 0 ? Math.ceil(reach) : null;
};

/**
 * Ширина панели по содержимому — для прижима у правого края окна. Мерится с
 * левым краем у нуля: у края окна ширина «по содержимому» ужалась бы до места,
 * что осталось справа. Без раскладки (jsdom) — нет замера.
 */
export const measureMentionWidth = (panel: HTMLElement | null): number | null => {
  if (!panel) {
    return null;
  }
  const left = panel.style.left;
  panel.style.left = '0px';
  const width = panel.getBoundingClientRect().width;
  panel.style.left = left;
  return width > 0 ? Math.ceil(width) : null;
};

/**
 * Начало координат `position: fixed` в клиентских координатах: где окажется
 * фиксированный узел, поставленный в 0, 0. В Chrome это 0, 0; в Safari при
 * панорамированной видимой области (клавиатура iOS) клиентские координаты и
 * `fixed` расходятся на её сдвиг (WebKit 257375). Меряется самой панелью — она
 * `position: fixed` — и сразу возвращается на место. Без раскладки — 0, 0.
 */
export const measureFixedOrigin = (panel: HTMLElement | null): { x: number; y: number } => {
  if (!panel) {
    return { x: 0, y: 0 };
  }
  const { top, left, bottom } = panel.style;
  panel.style.top = '0px';
  panel.style.left = '0px';
  panel.style.bottom = 'auto';
  const rect = panel.getBoundingClientRect();
  panel.style.top = top;
  panel.style.left = left;
  panel.style.bottom = bottom;
  return { x: rect.left, y: rect.top };
};
