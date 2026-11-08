/**
 * Шторка сущности поверх любого раздела (ADR-074, решения 1–3): продукт просит
 * хост открыть шторку задачи, страницы вики или карточку человека, рисует её
 * хост. Конвенция имени — ADR-011 (`ambt:<домен>:v<N>`); несовместимое
 * изменение payload — `:v2`, а не правка `:v1`.
 */
export const ENTITY_DRAWER_EVENT = 'ambt:drawer:v1';

/** Чья шторка: задача трекера, страница вики, человек. */
export type EntityDrawerKind = 'task' | 'wiki' | 'user';

/**
 * Что открыть. `ref` — значение query-параметра шторки, стабильный ключ, а не
 * название (ADR-074, решение 1):
 * - `task` — ключ задачи (`AMBT-15`; при переносе между досками не меняется);
 * - `wiki` — номер страницы в организации строкой, как в `/wiki/p/<номер>`;
 * - `user` — `users.id` человека, UUID в нижнем регистре.
 */
export interface EntityDrawerTarget {
  kind: EntityDrawerKind;
  ref: string;
}

/**
 * Сущность по ссылке своего стенда (ADR-074, решение 11): задача по ключу или
 * страница вики по номеру. Человек по ссылке упоминанием не становится.
 */
export interface EntityLinkTarget {
  kind: 'task' | 'wiki';
  ref: string;
}

/** Payload `ambt:drawer:v1`: открыть шторку `{ kind, ref }` или закрыть открытую `{ kind: null }`. */
export type EntityDrawerEventDetail = EntityDrawerTarget | { kind: null };

/**
 * Имя query-параметра шторки по её виду: `?task=AMBT-15`, `?wiki=128`,
 * `?user=<id>`. Порядок ключей — порядок разбора: если в адресе их несколько,
 * действует первый (ADR-074, решение 1, п. 2).
 */
export const ENTITY_DRAWER_PARAMS: Readonly<Record<EntityDrawerKind, string>> = {
  task: 'task',
  wiki: 'wiki',
  user: 'user',
};

/**
 * Параметры, которые живут со шторкой и уходят вместе с ней: `comment` —
 * подсветка комментария в шторке задачи (ADR-064, решение 8).
 */
export const ENTITY_DRAWER_COMPANION_PARAMS: Readonly<Record<EntityDrawerKind, readonly string[]>> =
  {
    task: ['comment'],
    wiki: [],
    user: [],
  };

/**
 * Пропсы содержимого шторки — экспоза продукта (`./TaskDrawer`, `./PageDrawer`)
 * и карточки человека (ADR-074, решение 3, п. 1). Хост грузит экспоз `import()`
 * модуля MF и монтирует его в `Drawer` с `flush`: шапку с «Закрыть ✕» рисует
 * содержимое.
 */
export interface EntityDrawerContentProps {
  /** Значение параметра: ключ задачи, номер страницы, `users.id`. */
  entityRef: string;
  /** Закрыть шторку: хост снимает параметр по правилам истории (решение 1). */
  onClose: () => void;
  /**
   * Перехват закрытия по Esc и щелчку по затемнению: пока обработчик задан,
   * хост зовёт его вместо закрытия (вопрос о несохранённом черновике), и
   * содержимое само зовёт `onClose`. `null` — снять перехват. «Назад» в
   * браузере и замену шторки другой перехват не останавливает: адрес уже
   * сменился.
   */
  interceptClose: (handler: (() => void) | null) => void;
}

declare global {
  interface WindowEventMap {
    /**
     * Продукт просит хост открыть или закрыть шторку сущности (ADR-074,
     * решение 2). Шторка одна за раз; payload проверяет хост.
     */
    'ambt:drawer:v1': CustomEvent<EntityDrawerEventDetail>;
  }
}
