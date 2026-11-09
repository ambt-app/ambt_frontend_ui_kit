import type { HTMLAttributes, ReactNode } from 'react';
import type { PersonCardStatus, TaskChipStatusTone, TaskChipType } from '../../../core';

export type { PersonCardStatus };

export interface PersonCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * Состояние (K-40, NF-16): `ready` (по умолчанию); `loading` — скелет;
   * `former` — «Бывший участник» с заглушкой; `noAccess` — «Нет доступа»;
   * `error` — «Не удалось загрузить» с `onRetry`.
   */
  status?: PersonCardStatus;
  /** Имя и фамилия одной строкой — заголовок карточки. */
  name?: string;
  /** Инициалы для плашки 76, если нет фотографии. */
  initials?: string;
  /** Фотография — адрес; плашка 76 с обрезкой радиусом (K-46). */
  avatarSrc?: string;
  /** Должность — строкой под именем. */
  position?: string;
  /** Почта — ссылкой `mailto:`. */
  email?: string;
  /** Роль в организации, уже переведённая. Не `role`: это имя ARIA-атрибута корня. */
  memberRole?: string;
  /** Отдел (у человека он один). */
  department?: string;
  /** Дата вступления, уже отформатированная продуктом. */
  joined?: string;
  /** Подписи сведений. Кит без словаря — умолчания английские. */
  emailLabel?: string;
  roleLabel?: string;
  departmentLabel?: string;
  joinedLabel?: string;
  /** Имя бывшего участника вместо имени. По умолчанию `Former member`. */
  formerLabel?: string;
  /** Закрыть шторку. Есть — в шапке «Закрыть ✕»: панель `flush`, шапки кита нет. */
  onClose?: () => void;
  /** Видимая подпись закрытия. По умолчанию `Close`. */
  closeLabel?: string;
  /** Повторить загрузку — у `error`. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Заголовок и строка состояний `noAccess` и `error`; умолчания — у `EntityDrawerState`. */
  stateTitle?: string;
  stateDescription?: ReactNode;
  /** Имя для скринридера, пока грузится. По умолчанию `Loading`. */
  loadingLabel?: string;
  /**
   * Блоки продуктов — `PersonCardSection` («Задачи»). Хост кладёт блок только
   * при доступе к продукту и прячет его на любой не-2xx (ADR-074, решение 9).
   */
  children?: ReactNode;
}

export interface PersonCardSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Подпись блока: «Задачи». */
  title: string;
  /** Блок пуст — строка 13 --sub: «Открытых задач нет». */
  emptyText?: string;
  /** Блок грузится (NF-16.9): три полосы скелета под подписью, `aria-busy`. */
  loading?: boolean;
  /** Строки (`PersonCardTask`) и «Ещё N» (`PersonCardMore`). */
  children?: ReactNode;
}

/** Строка задачи в блоке «Задачи» (NF-16.1): тип, ключ, название, статус. */
export interface PersonCardTaskProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Адрес шторки задачи (`entityDrawerHref`); обычный клик перехватывает потребитель. */
  href?: string;
  taskKey: string;
  title: string;
  /** Тип — иконка 14 его цветом. */
  type?: TaskChipType;
  /** Статус словом: «В работе». */
  status?: string;
  /** Категория колонки — цвет точки. По умолчанию `todo`. */
  statusTone?: TaskChipStatusTone;
  /**
   * Задача в архиве (K-50, WK-07.23): ключ и название --sub, точки нет — статус
   * словом («в архиве»), значок типа без цвета. Без значка — не передавайте
   * `type`: место значка держится, колонки стоят ровно.
   */
  archived?: boolean;
  /** Высота 40 и на ≤ 767 (блоки задач под страницей вики, WK-07.24); без него — 44. */
  dense?: boolean;
}

/** «Ещё N в трекере» — строка-ссылка в конце блока. */
export interface PersonCardMoreProps extends HTMLAttributes<HTMLElement> {
  href?: string;
  children: ReactNode;
}
