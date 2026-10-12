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

  const accepts = (event: DragEvent): boolean =>
    !disabled && hasDraggedFiles(Array.from(event.dataTransfer?.types ?? []));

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
      <button
        type="button"
        className={view.zoneClassName}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          if (!accepts(event)) {
            return;
          }
          event.preventDefault();
          depth.current += 1;
          setDragOver(true);
        }}
        onDragOver={(event) => {
          if (accepts(event)) {
            // Без `preventDefault` браузер не разрешит бросок.
            event.preventDefault();
          }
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
          if (!disabled) {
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
