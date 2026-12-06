import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { NotificationRowTaskType } from '../../../core';

export type { NotificationRowTaskType };

/** Плашка актёра — последнего в группе (ADR-065, р. 5): «Т. Алиев, Д. Соколова и ещё 1». */
export interface NotificationRowAvatar {
  /** Инициалы: «ТА». */
  initials?: string;
  /** Фотография вместо инициалов (K-46). */
  src?: string;
  /** Бывший участник (K-46): заглушка с иконкой человека. */
  former?: boolean;
}

/** Продукт уведомления: значок справа от времени и на плашке «Системы». */
export interface NotificationRowProduct {
  /** Значок продукта (`TrackerServiceIcon`): 14 справа, 18 на плашке «Системы». */
  icon: ReactNode;
  /** Имя значка для скринридера: «Трекер». */
  label: string;
}

/** Задача — вторая строка: иконка типа, ключ, название с многоточием. */
export interface NotificationRowTask {
  /** Ключ: «DEV-14». */
  taskKey: string;
  /** Название. Задача стёрта очисткой (ADR-065, р. 5, `EntityPurged`) — без названия. */
  title?: string;
  /** Тип — иконка 14 его цветом. Без типа иконки нет. */
  type?: NotificationRowTaskType;
  /** Имя иконки типа для скринридера: «Задача», «Баг». */
  typeLabel?: string;
}

/**
 * Строка — кнопка: `onClick` открывает задачу и отмечает прочитанным (решает
 * потребитель); остальные атрибуты ложатся на неё же. Доступное имя — видимый
 * текст строки целиком (NF-11): «кто · что», тип, ключ, название, отрывок,
 * продукт, время и «Не прочитано»; `aria-label` его заменяет.
 */
export interface NotificationRowProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'type'> {
  /**
   * Кто: «Д. Соколова», «Т. Алиев, Д. Соколова и ещё 1», «Система». Без него
   * первая строка — только `event` (незнакомый продукт: «Новое уведомление»).
   */
  who?: ReactNode;
  /** Что: «упоминание в комментарии», «вы назначены исполнителем». */
  event: ReactNode;
  /**
   * Плашка актёра 32. Без неё — плашка «Системы» со значком `product`; без
   * обоих — колокольчик незнакомого продукта (ADR-065, р. 10).
   */
  avatar?: NotificationRowAvatar;
  /** Продукт. У незнакомого продукта не передаётся — значка справа нет. */
  product?: NotificationRowProduct;
  /** Задача — вторая строка. У незнакомого продукта не передаётся. */
  task?: NotificationRowTask;
  /**
   * Отрывок — до двух строк, --sub. Строкой — голый текст; узлом — с чипами
   * (`TaskChip` / `WikiPageChip` с `size="compact"`, без `href`: строка — одна
   * кнопка, K-15), межстрочный 1.6.
   */
  quote?: ReactNode;
  /** Время словами: «12 мин назад», «вчера, 18:40». */
  time: ReactNode;
  /** Машинное время для `<time datetime>`: ISO 8601. */
  dateTime?: string;
  /** Не прочитано: первая строка 500 и точка --accent. */
  unread?: boolean;
  /** Имя точки для скринридера. Кит без словаря — по умолчанию `Unread`. */
  unreadLabel?: string;
  /**
   * Строка о задаче, к которой у читающего нет доступа (NF-31.9; ADR-091, р. 7):
   * замок в пунктирном квадрате вместо плашки, первая строка — `event`
   * («Задача недоступна») цветом --sub; `who`, `avatar`, `task` и `quote` не
   * рисуются. Время, продукт и «не прочитано» остаются. `aria-label`,
   * `aria-labelledby`, `aria-describedby` и `aria-description` потребителя в
   * этом режиме не ставятся: имя строки — только её видимый текст.
   */
  masked?: boolean;
}
