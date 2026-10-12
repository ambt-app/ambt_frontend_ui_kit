import type { HTMLAttributes } from 'react';

export interface UploadZoneProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onDrop' | 'children'> {
  /** Текст зоны до действия: «Перетащите файлы сюда или». */
  text: string;
  /** Выделенное действие: «выберите». */
  actionText: string;
  /** Файлы брошены в зону или выбраны в окне. Пустого списка не бывает. */
  onFiles: (files: File[]) => void;
  /** Фильтр окна выбора, как у `<input type="file">`. */
  accept?: string;
  /** Несколько файлов за раз. По умолчанию `true`. */
  multiple?: boolean;
  /** Загрузки нет (375): вместо зоны строка `unavailableText` с замком. */
  unavailable?: boolean;
  /** «Добавить файл можно с компьютера». */
  unavailableText?: string;
  /** Зона выключена: не принимает ни брошенное, ни выбор. */
  disabled?: boolean;
  /** «Над зоной» принудительно — витрина и тесты; иначе зона ведёт его сама. */
  dragOver?: boolean;
}
