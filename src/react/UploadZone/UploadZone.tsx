import { LockIcon } from '@ambt-app/icons/react';
import { type DragEvent, type FC, useRef, useState } from 'react';
import { hasDraggedFiles, resolveUploadZoneView } from '../../core';
import type { UploadZoneProps } from './model/types';

/**
 * Зона загрузки файлов (K-21). Логика — в ядре (`core/UploadZone`), здесь —
 * перетаскивание и окно выбора.
 *
 * Вся зона — кнопка: нажатие, Enter и пробел открывают окно выбора, файлы
 * можно и бросить. «Над зоной» ведёт сама зона счётчиком входов: перетаскивание
 * над текстом внутри неё шлёт `dragleave` с самой зоны, и без счётчика подсветка
 * мигала бы.
 */
export const UploadZone: FC<UploadZoneProps> = ({
  text,
  actionText,
  onFiles,
  accept,
  multiple = true,
  unavailable = false,
  unavailableText,
  disabled = false,
  dragOver: dragOverProp,
  className,
  ...rest
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [dragOver, setDragOver] = useState(false);
  const view = resolveUploadZoneView({
    dragOver: dragOverProp ?? dragOver,
    unavailable,
    className,
  });

  const deliver = (list: FileList | null): void => {
    const files = list ? Array.from(list) : [];
    if (files.length > 0) {
      onFiles(multiple ? files : files.slice(0, 1));
    }
  };

  const draggingFiles = (event: DragEvent): boolean =>
    hasDraggedFiles(Array.from(event.dataTransfer?.types ?? []));

  /**
   * Тащат файлы — бросок гасится всегда, и у выключенной зоны тоже: иначе
   * браузер откроет файл в этой вкладке, и несохранённая правка уйдёт вместе
   * со страницей. Выключенная зона только не принимает: `dropEffect` — `none`.
   */
  const holdDrop = (event: DragEvent): boolean => {
    if (!draggingFiles(event)) {
      return false;
    }
    event.preventDefault();
    if (disabled && event.dataTransfer) {
      event.dataTransfer.dropEffect = 'none';
    }
    return !disabled;
  };

  if (!view.showZone) {
    return (
      <div {...rest} className={view.rootClassName}>
        <p className={view.hintClassName}>
          <LockIcon className={view.hintIconClassName} aria-hidden />
          {unavailableText}
        </p>
      </div>
    );
  }

  return (
    <div {...rest} className={view.rootClassName}>
      {/* Не нативный `disabled`: выключенной кнопке Chrome не доставляет события
          перетаскивания, и бросок на неё нечем было бы погасить. */}
      <button
        type="button"
        className={view.zoneClassName}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (!disabled) {
            inputRef.current?.click();
          }
        }}
        onDragEnter={(event) => {
          if (!holdDrop(event)) {
            return;
          }
          depth.current += 1;
          setDragOver(true);
        }}
        onDragOver={(event) => {
          // Без `preventDefault` браузер не разрешит бросок, а файл откроет сам.
          holdDrop(event);
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) {
            setDragOver(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          depth.current = 0;
          setDragOver(false);
          if (!disabled && draggingFiles(event)) {
            deliver(event.dataTransfer.files);
          }
        }}
      >
        {text} <span className={view.actionClassName}>{actionText}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        hidden
        tabIndex={-1}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          deliver(event.target.files);
          // Тот же файл ещё раз — снова событие.
          event.target.value = '';
        }}
      />
    </div>
  );
};
