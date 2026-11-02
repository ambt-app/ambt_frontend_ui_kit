import type { HTMLAttributes, ReactNode } from 'react';
import type { PersonCardStatus } from '../../../core';

export type { PersonCardStatus };

export interface PersonCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * Состояние (ADR-074, решение 9): `ready` (по умолчанию), `loading` —
   * заглушки, `former` — «Бывший участник» без данных, `error` — «Не удалось
   * загрузить» с `onRetry`.
   */
  status?: PersonCardStatus;
  /** Имя и фамилия одной строкой — заголовок карточки. */
  name?: string;
  /** Инициалы для плашки 64, если нет фотографии. */
  initials?: string;
  /** Фотография (`<img>`) вместо инициалов: кладётся в плашку `Avatar` 64. */
  avatar?: ReactNode;
  /** Должность — строкой под именем. */
  position?: string;
  /** Почта — ссылкой `mailto:`. */
  email?: string;
  /** Отдел (у человека он один). */
  department?: string;
  /**
   * Роль в организации, уже переведённая: «Администратор». Не `role`: это имя
   * ARIA-атрибута корня.
   */
  memberRole?: string;
  /** Дата вступления, уже отформатированная продуктом. */
  joined?: string;
  /** Подписи сведений. Кит без словаря — умолчания английские. */
  emailLabel?: string;
  departmentLabel?: string;
  roleLabel?: string;
  joinedLabel?: string;
  /** Закрыть шторку. Есть — сверху «Закрыть ✕»: панель `flush`, шапки кита нет. */
  onClose?: () => void;
  /** Видимая подпись закрытия. По умолчанию `Close`. */
  closeLabel?: string;
  /** Повторить загрузку — у `error`. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Заголовок и пояснение состояний `former` и `error`; умолчания — у `EntityDrawerState`. */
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
  children?: ReactNode;
}
