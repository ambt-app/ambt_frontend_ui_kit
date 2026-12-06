import {
  type DragEvent,
  type FC,
  type HTMLAttributes,
  type ReactNode,
  useRef,
  useState,
} from 'react';
import { hasDraggedFiles, uploadZoneClassNames } from '../../core';

export interface UploadDropAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onDrop'> {
  /** Текст карточки при перетаскивании: «Отпустите, чтобы прикрепить к задаче». */
  text: string;
  /** Имя области для скринридера: «Прикрепить файлы к задаче DEV-14». */
  label: string;
  /** Пояснение под текстом, если есть: «3 файла». */
  hint?: ReactNode;
  /** Файлы брошены в область, а не в поле внутри неё. Пустого списка не бывает. */
  onFiles: (files: File[]) => void;
  /**
   * Бросать нельзя (архивная задача, «Читает», 375): накладки нет, брошенный
   * файл гасится — браузер не откроет его в этой вкладке.
   */
  disabled?: boolean;
  /** «Над областью» принудительно — витрина и тесты; иначе область ведёт его сама. */
  dragOver?: boolean;
  children: ReactNode;
}

/**
 * Зона броска во всю область (NF-30.7; расширение K-21): обёртка содержимого —
 * шторки задачи. Пока над ней тащат файлы, поверх — рамка и «Отпустите, чтобы
 * прикрепить…». Накладка не ловит указатель: поле правки внутри (описание,
 * комментарий) принимает бросок само и гасит событие (`preventDefault`), тогда
 * область его не берёт. «Над областью» ведётся счётчиком входов — вход в
 * дочерний элемент шлёт `dragleave` с родителя.
 */
export const UploadDropArea: FC<UploadDropAreaProps> = ({
  text,
  label,
  hint,
  onFiles,
  disabled = false,
  dragOver: dragOverProp,
  className,
  children,
  ...rest
}) => {
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const shown = !disabled && (dragOverProp ?? over);

  const files = (event: DragEvent): boolean =>
    hasDraggedFiles(Array.from(event.dataTransfer?.types ?? []));

  const reset = (): void => {
    depth.current = 0;
    setOver(false);
  };

  return (
    // Обёртка — не элемент управления: перетаскивание мышью, путь с клавиатуры —
    // «+ Файл» потребителя.
    // biome-ignore lint/a11y/noStaticElementInteractions: только события броска файлов
    <div
      {...rest}
      className={[uploadZoneClassNames.area, className].filter(Boolean).join(' ')}
      onDragEnter={(event) => {
        if (!files(event)) {
          return;
        }
        depth.current += 1;
        setOver(true);
      }}
      onDragOver={(event) => {
        if (!files(event) || event.defaultPrevented) {
          return;
        }
        // Без `preventDefault` браузер не разрешит бросок, а файл откроет сам.
        event.preventDefault();
        if (disabled && event.dataTransfer) {
          event.dataTransfer.dropEffect = 'none';
        }
      }}
      onDragLeave={(event) => {
        if (!files(event)) {
          return;
        }
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) {
          setOver(false);
        }
      }}
      onDrop={(event) => {
        const handled = event.defaultPrevented;
        reset();
        if (!files(event) || handled) {
          return;
        }
        event.preventDefault();
        const list = Array.from(event.dataTransfer.files);
        if (!disabled && list.length > 0) {
          onFiles(list);
        }
      }}
    >
      {children}
      {shown ? (
        <div className={uploadZoneClassNames.areaOverlay}>
          {/* biome-ignore lint/a11y/useSemanticElements: область броска, не раздел документа */}
          <div role="region" aria-label={label} className={uploadZoneClassNames.areaFrame}>
            <div className={uploadZoneClassNames.areaCard}>
              <span className={uploadZoneClassNames.areaText}>{text}</span>
              {hint ? <span className={uploadZoneClassNames.areaHint}>{hint}</span> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
