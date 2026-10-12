import type { HTMLAttributes } from 'react';
import type { TreeAddVisibility, TreeItem, TreeSize, TreeStatus } from '../../../core';

export type { TreeAddVisibility, TreeItem, TreeSize, TreeStatus };

/** Подписи дерева. Кит без i18n: умолчания английские, передавайте свои. */
export interface TreeLabels {
  /** Шеврон свёрнутого узла: «Развернуть «{название}»». */
  expand?: (label: string) => string;
  /** Шеврон раскрытого узла: «Свернуть «{название}»». */
  collapse?: (label: string) => string;
  /** «+» ряда: «Новая страница внутри «{название}»». */
  add?: (label: string) => string;
  /** Подпись загрузки для скринридера: «Загрузка страниц». */
  loading?: string;
  /** Заголовок сбоя: «Не удалось загрузить страницы». */
  errorTitle?: string;
  /** Пояснение сбоя: «Проверьте соединение и повторите запрос.». */
  errorText?: string;
  /** Кнопка сбоя: «Повторить». */
  retry?: string;
}

/** «+ Страница» внизу панели — новая страница в корне пространства. */
export interface TreeAddRoot {
  /** Видимая подпись: «+ Страница». */
  label: string;
  /** Имя для скринридера: «Новая страница в корне пространства». */
  ariaLabel?: string;
  onAdd: () => void;
}

export interface TreeProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'onToggle' | 'role'> {
  /** Доступное имя дерева: «Страницы пространства «Разработка»». */
  label: string;
  /** Страницы верхнего уровня с загруженными детьми. */
  items: readonly TreeItem[];
  /** Раскрытые узлы — управляет потребитель: по раскрытию он подгружает детей. */
  expandedIds: readonly string[];
  /** Раскрыть или свернуть узел: шеврон, → и ←. */
  onToggle: (id: string, expanded: boolean) => void;
  /** Открытая страница: подложка --s2, маркер, `aria-selected`. */
  selectedId?: string | null;
  /** Открыть страницу: нажатие на ряд, Enter или пробел. */
  onOpen?: (id: string) => void;
  /** «+» у ряда — новая дочерняя страница. Без него «+» нет: читатель, архив. */
  onAdd?: (parentId: string) => void;
  /** «+» под курсором и в фокусе (`hover`, панель) или всегда (`always`, шторка и лист). */
  addVisibility?: TreeAddVisibility;
  /** `md` — панель и шторка, `lg` — лист 375. По умолчанию `md`. */
  size?: TreeSize;
  /** «+ Страница» внизу. Без него низа нет. */
  addRoot?: TreeAddRoot;
  /** `ready`, `loading` — заглушки, `error` — сбой. По умолчанию `ready`. */
  status?: TreeStatus;
  /** Повторить загрузку после сбоя. Без него кнопки нет. */
  onRetry?: () => void;
  labels?: TreeLabels;
}
