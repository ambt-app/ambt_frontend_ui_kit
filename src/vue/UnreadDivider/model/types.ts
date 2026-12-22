export interface UnreadDividerProps {
  /**
   * Подпись: «Новые сообщения» / «New messages». Она же имя разделителя для скринридера
   * (`aria-label`), если потребитель не задал своё. Вместо строки в подписи можно поставить слот.
   */
  label: string;
}
