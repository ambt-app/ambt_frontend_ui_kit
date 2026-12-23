import type { Ref } from 'react';
import type {
  MentionAnchorMode,
  MentionFieldRect,
  MentionGroupLabels,
  MentionOption,
  MentionOptionKind,
  MentionSuggestCloseReason,
  MentionSuggestKind,
  MentionSuggestStatus,
  SheetPresentation,
} from '../../../core';

export type {
  MentionAnchorMode,
  MentionFieldRect,
  MentionGroupLabels,
  MentionOption,
  MentionOptionKind,
  MentionSuggestCloseReason,
  MentionSuggestKind,
  MentionSuggestStatus,
};

/**
 * Якорь без поля ввода — редактор оформленного текста (ADR-067, решение 7).
 * Каретку `contenteditable` номером символа не найти: место «@» отдаёт сам
 * редактор (`clientRect()` подсказки TipTap).
 */
export interface MentionVirtualAnchor {
  /**
   * Узел с фокусом и набором — `contenteditable` редактора. Ему подсказка ставит
   * `aria-controls`, `aria-activedescendant` и `aria-autocomplete`, по его уходу
   * фокуса просит закрыться, его рост и прокрутку отслеживает. Лист ниже 768 —
   * во всю его ширину.
   */
  element: HTMLElement;
  /**
   * Прямоугольник «@» с набранным в координатах окна (`DOMRect` подходит).
   * Читается на каждом замере; `null` — места нет, подсказка вставлена, но не
   * видна.
   */
  getRect: () => MentionFieldRect | null;
}

/** Ручка подсказки — для якоря без поля ввода. */
export interface MentionSuggestHandle {
  /**
   * Нажатие в узле виртуального якоря. У такого якоря подсказка своего
   * слушателя клавиш не вешает: редактор сам разбирает нажатия и отдаёт их сюда
   * (`onKeyDown` подсказки TipTap), иначе Enter и стрелки сработали бы дважды.
   * `true` — нажатие забрано: у события уже вызваны `preventDefault` и
   * `stopPropagation`, редактору его не обрабатывать. Подсказка закрыта —
   * всегда `false`.
   */
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export interface MentionSuggestProps {
  /**
   * Вид строки: `people` (по умолчанию) — плашка, имя и почта (K-14);
   * `pages` — подсказка страниц вики «[[» (K-44): иконка страницы, название
   * с подсветкой `query`, пространство (`hint`) и номер (`meta`), ширина до
   * 380, загрузка — скелет. Триггер «[[» и формат токена — дело потребителя.
   */
  kind?: MentionSuggestKind;
  /** Набранное после триггера — подсветка совпадения в названии (K-44). */
  query?: string;
  /**
   * Сноска под списком, 12.5 --sub: «Показаны первые 20 — уточните запрос»
   * (NF-17.10). «Пусто до ввода» — это `emptyText` при пустом `query`.
   */
  note?: string;
  /** Подсказка открыта. Открывает и закрывает потребитель: он разбирает «@». */
  open: boolean;
  /**
   * Поле, у каретки которого стоит подсказка. Фокус остаётся в нём: пока
   * подсказка открыта, она забирает у поля стрелки, Enter, Tab и Esc и ставит
   * ему `aria-controls`, `aria-activedescendant` и `aria-autocomplete="list"`.
   *
   * Без поля ввода — виртуальный якорь `{ element, getRect }` (редактор): место
   * «@» даёт `getRect`, клавиши редактор передаёт через `ref` (`onKeyDown`
   * ручки), над полем и под ним — от строки каретки, а не от всего узла.
   */
  anchor: HTMLTextAreaElement | HTMLInputElement | MentionVirtualAnchor | null;
  /**
   * Где подсказка у поля ввода. `field` (по умолчанию) — над полем, левым краем
   * под «@» (поле комментария, K-14, NF-07.5). `caret` — под строкой каретки, а
   * если снизу тесно — над ней (описание задачи, NF-17.5…17.11): высокое поле не
   * уводит панель на шапку шторки. Строка — по `selectionStart` поля, перемер —
   * на вводе, сдвиге каретки (стрелки, щелчок), прокрутке поля и ресайзе.
   * Виртуальный якорь и так стоит у строки каретки — ему режим не нужен.
   */
  anchorMode?: MentionAnchorMode;
  /**
   * Номер символа «@» в значении поля: от 768 левый край панели встаёт под
   * ним (K-14). Ниже 768 подсказка над полем во всю ширину, номер не нужен.
   * У виртуального якоря не нужен: место «@» даёт `getRect`. По умолчанию 0.
   */
  caretIndex?: number;
  /** Участники — уже отфильтрованные по набранному. */
  options: readonly MentionOption[];
  /** Выбран участник: Enter, Tab или нажатие на строку. */
  onSelect: (option: MentionOption) => void;
  /** Просьба закрыть: Esc (`escape`) или уход фокуса из поля (`blur`). */
  onClose: (reason: MentionSuggestCloseReason) => void;
  /** Справочник: `ready`, `loading`, `error`. По умолчанию `ready`. */
  status?: MentionSuggestStatus;
  /**
   * Имя списка для скринридера: «Упомянуть участника». Умолчание кита
   * английское — передавайте подпись из своего i18n. По умолчанию: `Mention`.
   */
  label?: string;
  /** Пустая выдача (NF-07.16). По умолчанию: `No matches`. */
  emptyText?: string;
  /**
   * Пояснение под `emptyText` (CH-8.1.3: «Подсказываются только те, кто видит канал»): заголовок
   * 13/500 и строка --sub. Без него пустая выдача — одна строка, как прежде.
   */
  emptyDescription?: string;
  /**
   * Заголовки групп по виду пункта (`MentionOption.kind`): «Люди», «Отделы», «Все» (CH-8.1.1).
   * Порядок пунктов задаёт потребитель, заголовок встаёт перед каждой полосой одного вида. Не
   * передан — плоский список: запрос, ЛС и группа ЛС (CH-8.1.2, 8.5). Когда показывать группы —
   * решает потребитель.
   */
  groups?: MentionGroupLabels;
  /**
   * Строка клавиш под списком — «↑↓ выбрать · ↵ вставить · Esc закрыть» (CH-8.1.1): только у
   * панели от 768 и только над выдачей, на листе (375, CH-8.1.6) клавиатуры нет; панель от 768 — CH-8.1.5. Не передана — строки нет.
   */
  keysHint?: string;
  /** Справочник не загрузился (NF-07.17). По умолчанию: `Could not load the list`. */
  errorText?: string;
  /** Справочник грузится. По умолчанию: `Loading…`. */
  loadingText?: string;
  /**
   * Вид: `auto` — у каретки от 768 и над полем во всю ширину уже (ADR-058);
   * `panel` / `sheet` — задан потребителем. По умолчанию `auto`.
   */
  presentation?: SheetPresentation;
  /**
   * Лист (ниже 768) прижат к низу окна во всю ширину на этой высоте от низа —
   * над сокращённой панелью и клавиатурой редактора, как меню «/» (WK-14.6):
   * строки 52, плашка 28. Без него лист — над полем во всю его ширину
   * (NF-07.5). От 768 не действует.
   */
  sheetBottom?: number;
  className?: string;
  /** Основа `id` списка и строк. По умолчанию — свой `useId`. */
  id?: string;
  /** Ручка: нажатия виртуального якоря (`onKeyDown`). Полю ввода не нужна. */
  ref?: Ref<MentionSuggestHandle>;
}
