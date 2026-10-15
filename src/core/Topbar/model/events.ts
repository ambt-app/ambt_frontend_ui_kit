/**
 * Крошки топбара от ремоута (ADR-070): ремоут сообщает хвост пути после крошки
 * раздела, хост рисует. Конвенция имени — ADR-011 (`ambt:<домен>:v<N>`);
 * несовместимое изменение payload — `:v2`, а не правка `:v1`.
 */
export const TOPBAR_EVENT = 'ambt:topbar:v1';

/** Сегмент хвоста крошек топбара (ADR-070, решение 1). */
export interface TopbarCrumb {
  /** Уже переведённая подпись: пространство, доска, «Корзина». Перевод — у ремоута. */
  label: string;
  /** Внутренний путь приложения; без него сегмент — подпись, не ссылка. */
  to?: string;
}

/** Payload `ambt:topbar:v1`. */
export interface TopbarEventDetail {
  /** Ключ продукта из реестра хоста (`wiki`, `tracker`) — владелец хвоста. */
  product: string;
  /** Хвост после крошки раздела целиком; пустой — сбросить. */
  crumbs: TopbarCrumb[];
}

declare global {
  interface WindowEventMap {
    /**
     * Ремоут задаёт хвост крошек топбара после крошки раздела (ADR-070). Хвост
     * целиком заменяет прежний; проверяет payload хост (решение 3).
     */
    'ambt:topbar:v1': CustomEvent<TopbarEventDetail>;
  }
}
