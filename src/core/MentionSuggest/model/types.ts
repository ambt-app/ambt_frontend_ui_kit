import type { SheetResolvedPresentation } from '../../shared/sheet';

/**
 * Участник в подсказке упоминаний (K-14). Формат упоминания в тексте и разбор
 * «@» — дело потребителя: кит только показывает список и сообщает выбор.
 */
export interface MentionOption {
  /** Идентификатор, который потребитель положит в упоминание. */
  value: string;
  /** Имя строкой: «Д. Соколова». */
  label: string;
  /** Вторая строка — почта: различает тёзок. */
  hint?: string;
  /** Инициалы для плашки 26. */
  initials?: string;
}

/**
 * Состояние справочника. `loading` — справочник ещё грузится, `error` — не
 * загрузился: вместо списка строка состояния с подписью потребителя.
 */
export type MentionSuggestStatus = 'ready' | 'loading' | 'error';

/** Почему подсказка просит закрыться. */
export type MentionSuggestCloseReason = 'escape' | 'blur';

export interface MentionSuggestViewInput {
  presentation?: SheetResolvedPresentation;
  status?: MentionSuggestStatus;
  /** Сколько участников в выдаче. */
  count: number;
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
  /** Строка состояния вместо списка и что в ней. */
  statusKind: 'loading' | 'error' | 'empty' | null;
  isSheet: boolean;
}

export interface MentionOptionView {
  className: string;
  textClassName: string;
  labelClassName: string;
  hintClassName: string;
  showHint: boolean;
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
  /**
   * Куда раскрываться, когда места хватает с обеих сторон. `top` — над полем:
   * поле комментария (K-14, NF-07.5), список не закрывает ленту под ним.
   * `bottom` — под строкой каретки: редактор (WK-14.1), над строкой — заголовок
   * и панель инструментов. По умолчанию `top`.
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
  /** Ширина листа — ширина поля; у панели — по содержимому, до `maxWidth`. */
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
