import type { HTMLAttributes } from 'react';
import type { MessageChipUnavailable } from '../../../core';

export type { MessageChipUnavailable };

/**
 * Атрибуты и обработчики (`id`, `data-*`, `onClick`) ложатся на корень в обоих
 * видах — и на ссылку, и на текст без неё; поэтому тип — общий `HTMLElement`,
 * а атрибуты ссылки — только `href`, `target` и `rel`.
 */
export interface MessageChipProps extends HTMLAttributes<HTMLElement> {
  /**
   * Адрес сообщения `/chat/c/<беседа>/m/<сообщение>` — чип становится ссылкой.
   * У «недоступно» и «нет гранта» ссылки нет, даже если адрес передан; у
   * «удалено» остаётся: беседа откроется на строке «Сообщение удалено» (K-63).
   * Без `href` — текст.
   */
  href?: string;
  target?: string;
  rel?: string;
  /** Автор: «Т. Алиев» — кит добавляет двоеточие. У недоступного не рисуется. */
  author?: string;
  /** Начало текста до 140 знаков сводки; обрезается многоточием по ширине. У недоступного не рисуется. */
  text?: string;
  /** Где: «#Релиз 1.6», у ЛС — «Личные сообщения». У недоступного не рисуется. */
  note?: string;
  /** Недоступно: `deleted`, `notFound` (замок) или `noGrant` (402 / 403 на всю пачку). */
  unavailable?: MessageChipUnavailable;
  /** Слово у недоступного сообщения. Кит без словаря — `Message`. */
  messageLabel?: string;
  /** Подписи после «·». Умолчания английские: `deleted`, `unavailable`. */
  deletedLabel?: string;
  notFoundLabel?: string;
}
