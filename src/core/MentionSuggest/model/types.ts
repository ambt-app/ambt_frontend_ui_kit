import type { SheetResolvedPresentation } from '../../shared/sheet';

/**
 * Кого называет пункт подсказки (AMBT-695, K7b; ADR-104, решение 1): человека (по умолчанию),
 * отдел или всю беседу. Кит различает их видом строки (плашка с лицом или значком) и группой;
 * что положить в текст — решает потребитель по этому полю (редактор ставит узел).
 */
export type MentionOptionKind = 'person' | 'department' | 'channel';

/**
 * Заголовки групп подсказки по виду пункта («Люди», «Отделы», «Все»). Группа без подписи
 * заголовка не получает; весь объект не передан — список плоский. Подписи — из i18n потребителя.
 */
export type MentionGroupLabels = Partial<Record<MentionOptionKind, string>>;

/**
 * Участник в подсказке упоминаний (K-14). Формат упоминания в тексте и разбор
 * «@» — дело потребителя: кит только показывает список и сообщает выбор.
 */
export interface MentionOption {
  /** Идентификатор, который потребитель положит в упоминание. */
  value: string;
  /**
   * Вид пункта (CH-8.1): `department` и `channel` — плашка 26 со значком вместо лица, вторая строка
   * (`hint`) обычным шрифтом и переносится — «увидят 5 из 6», «уведомит 11 человек»; у @канал
   * `value` — любая метка (в узле её нет). Без поля — человек.
   */
  kind?: MentionOptionKind;
  /** Имя строкой: «Д. Соколова». */
  label: string;
  /** Вторая строка — почта: различает тёзок. */
  hint?: string;
  /** Инициалы для плашки 26. */
  initials?: string;
  /**
   * Фотография человека в плашке (AMBT-481): без неё или при ошибке загрузки —
   * `initials`, повторного запроса нет.
   */
  avatarSrc?: string;
  /** Справа моно 11 --sub — номер страницы у подсказки «[[» (K-44). */
  meta?: string;
  /**
   * Бейдж после имени — Badge neutral кита: метка «Гость» (ADR-093 р. 7,
   * NF-33.4). В подсказке места хватает и на 375 — остаётся словом. Текст —
   * из i18n потребителя, входит в имя пункта.
   */
  badge?: string;
}

/**
 * Вид строки: `people` — плашка, имя и почта (K-14); `pages` — иконка
 * страницы, название с подсветкой, пространство и номер (K-44).
 */
export type MentionSuggestKind = 'people' | 'pages';

/**
 * Где подсказка у поля ввода: `field` — над полем у «@» (поле комментария,
 * K-14, NF-07.5); `caret` — под строкой каретки (описание задачи,
 * NF-17.5…17.11): высокое поле не уводит её ни на шапку шторки, ни от каретки.
 */
export type MentionAnchorMode = 'field' | 'caret';

/**
 * Состояние справочника. `loading` — справочник ещё грузится, `error` — не
 * загрузился: вместо списка строка состояния с подписью потребителя.
 */
export type MentionSuggestStatus = 'ready' | 'loading' | 'error';

/** Почему подсказка просит закрыться. */
export type MentionSuggestCloseReason = 'escape' | 'blur';

export interface MentionSuggestViewInput {
  kind?: MentionSuggestKind;
  presentation?: SheetResolvedPresentation;
  status?: MentionSuggestStatus;
  /** Сколько участников в выдаче. */
  count: number;
  /** Передана строка клавиш: она показывается только у панели и только над выдачей (CH-8.1.1). */
  hasKeys?: boolean;
  /** Лист прижат к низу окна во всю ширину (`MentionPlanInput.dock`, WK-14.6). */
  docked?: boolean;
  className?: string;
}

export interface MentionSuggestView {
  rootClassName: string;
  listClassName: string;
  statusClassName: string;
  /** Список пунктов: есть выдача и справочник готов. */
  showList: boolean;
  /** Строка клавиш под списком: от 768 (CH-8.1.5); на листе (375, CH-8.1.6) клавиатуры нет. */
  showKeys: boolean;
  keysClassName: string;
  /** Строка состояния вместо списка и что в ней. */
  statusKind: 'loading' | 'error' | 'empty' | null;
  isSheet: boolean;
}

export interface MentionOptionView {
  /** Отдел или @канал: плашка со значком, вторая строка обычным шрифтом. */
  isGroup: boolean;
  plateClassName: string;
  className: string;
  textClassName: string;
  labelClassName: string;
  hintClassName: string;
  showHint: boolean;
  iconClassName: string;
  metaClassName: string;
  showMeta: boolean;
}

/** Подряд идущие пункты одного вида под своим заголовком (CH-8.1.1). */
export interface MentionOptionRun {
  kind: MentionOptionKind;
  /** Заголовок группы; `null` — без заголовка (список плоский или подписи для вида нет). */
  label: string | null;
  items: { option: MentionOption; index: number }[];
}

/** Нажатие, которое подсказка забирает у поля. */
export interface MentionKeyInput {
  key: string;
  shiftKey?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  /** Ввод через IME: Enter подтверждает слово, а не выбирает участника. */
  isComposing?: boolean;
}

export type MentionKeyAction =
  | { type: 'move'; index: number }
  | { type: 'select'; index: number }
  | { type: 'close' };

/** Прямоугольник поля в координатах окна (`getBoundingClientRect`). */
export interface MentionFieldRect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

export interface MentionPlanInput {
  field: MentionFieldRect;
  /** Каретка от левого края поля (`measureTextareaCaret`). */
  caretLeft: number;
  viewport: { width: number; height: number };
  presentation: SheetResolvedPresentation;
  /**
   * Видимая полоса окна по вертикали, в тех же координатах, что `field`:
   * iOS панорамирует видимую область к полю (выше неё подсказку не видно), а
   * снизу её закрывает экранная клавиатура. По умолчанию — всё окно.
   */
  visible?: { top: number; bottom: number };
  /**
   * Где оказывается начало координат `position: fixed` (точка 0, 0) в
   * координатах `field` (`measureFixedOrigin`). В Chrome 0, 0. В Safari при
   * панорамированной видимой области клиентские координаты и `fixed` расходятся
   * на её сдвиг (WebKit 257375) — план переводит место панели в `fixed` по нему.
   */
  origin?: { x: number; y: number };
  /**
   * Замеренная ширина панели по содержимому. У края окна панель прижимается по
   * ней, а не по наибольшей 340: иначе узкая панель отъезжала бы от «@».
   */
  panelWidth?: number | null;
  /** Наибольшая ширина панели: 340 у людей, 380 у страниц (K-44). */
  maxWidth?: number;
  /**
   * Ширина панели ровно `maxWidth`, а не по содержимому: кадры чата CH-8.1.1…
   * CH-8.1.5 — `width: 340px` во всех режимах. В окне уже 340 + поля — по окну. Лист (ниже 768)
   * её не читает: он во всю ширину поля.
   */
  fixedWidth?: boolean;
  /**
   * Куда раскрываться, когда места хватает с обеих сторон. `top` — над полем:
   * поле комментария (K-14, NF-07.5), список не закрывает ленту под ним.
   * `bottom` — под строкой каретки: редактор (WK-14.1), над строкой — заголовок
   * и панель инструментов; описание задачи (`anchorMode: 'caret'`, NF-17.5).
   * По умолчанию `top`.
   */
  prefer?: 'top' | 'bottom';
  /**
   * Лист прижат к низу окна во всю ширину на этой высоте от низа — над
   * сокращённой панелью редактора и клавиатурой, как меню «/» (WK-14.6). Только
   * для `sheet`; без него лист — над полем во всю его ширину (NF-07.5).
   */
  dock?: number | null;
}

/** Где стоит подсказка: `position: fixed` от окна. */
export interface MentionPlan {
  left: number;
  /** Ширина листа — ширина поля; у панели — по содержимому, до `maxWidth`; при `fixedWidth` — ровно `maxWidth`. */
  width: number | null;
  maxWidth: number | null;
  /** Над полем — расстояние от низа окна, под полем — от верха. */
  bottom: number | null;
  top: number | null;
  maxHeight: number;
  placement: 'top' | 'bottom';
}

/** Стили панели: адаптеру остаётся положить их инлайном. */
export interface MentionPanelStyle {
  left?: string;
  top?: string;
  bottom?: string;
  width?: string;
  maxWidth?: string;
  maxHeight?: string;
  visibility?: 'hidden';
}
