import { DeletedIcon } from '@ambt-app/icons/react';
import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import { type FC, useId } from 'react';
import {
  RICH_TEXT_CAPTION_MAX,
  RICH_TEXT_IMAGE_WIDTHS,
  type RichTextImageWidth,
  richTextClassNames,
} from '../../../core/RichText';
import { useRichTextContext } from '../context';
import { cleanText } from '../extensions/sanitize';

const cls = (...names: (string | false | null | undefined)[]): string =>
  names.filter(Boolean).join(' ');

const readWidth = (value: unknown): RichTextImageWidth =>
  RICH_TEXT_IMAGE_WIDTHS.find((width) => width === value) ?? 'full';

/**
 * Картинка в тексте (K-29, WK-15): блок с подписью, ширина «Во всю ширину» или
 * «Меньше». В чтении нажатие открывает просмотр K-30 у потребителя. В правке
 * выбранная картинка показывает ширину и поле подписи (WK-15.3) вместо подписи.
 * Загрузка, сбой загрузки и линия места вставки — декорации редактора, не узел.
 */
export const ImageView: FC<ReactNodeViewProps> = ({ node, selected, editor, updateAttributes }) => {
  const { resolveImage, onOpenImage, labels, compact = false } = useRichTextContext();
  const groupName = useId();
  const attachmentId = typeof node.attrs.attachmentId === 'string' ? node.attrs.attachmentId : '';
  const width = readWidth(node.attrs.width);
  const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption : '';
  const image = attachmentId ? (resolveImage?.(attachmentId) ?? null) : null;
  // На 375 картинка в правке только показывается (WK-12.10).
  const editing = editor.isEditable && !compact;
  const alt = caption || image?.name || '';

  const widthLabel = (value: RichTextImageWidth): string =>
    value === 'full' ? labels.imageWidthFull : labels.imageWidthSmall;

  return (
    <NodeViewWrapper
      as="figure"
      className={cls(
        richTextClassNames.image,
        width === 'small' && richTextClassNames.imageSmall,
        editing && selected && richTextClassNames.imageSelected,
      )}
      data-attachment-id={attachmentId}
    >
      <div className={richTextClassNames.imageBox}>
        {image === null ? (
          <span
            className={richTextClassNames.imageMissing}
            role="img"
            aria-label={labels.imageMissing}
          >
            <DeletedIcon className={richTextClassNames.imageMissingIcon} aria-hidden />
            {labels.imageMissing}
          </span>
        ) : !editing && onOpenImage ? (
          <button
            type="button"
            className={richTextClassNames.imagePicture}
            aria-label={alt}
            onClick={() => onOpenImage(attachmentId)}
          >
            <img src={image.src} alt="" loading="lazy" />
          </button>
        ) : (
          <img
            className={richTextClassNames.imagePicture}
            src={image.src}
            alt={alt}
            loading="lazy"
          />
        )}
      </div>
      {editing && selected ? (
        <div className={richTextClassNames.imageControls}>
          <fieldset className={richTextClassNames.imageWidths}>
            <legend className={richTextClassNames.imageWidthsLegend}>{labels.imageWidth}</legend>
            {RICH_TEXT_IMAGE_WIDTHS.map((value) => (
              <label key={value} className={richTextClassNames.imageWidth}>
                <input
                  type="radio"
                  name={groupName}
                  value={value}
                  checked={value === width}
                  onChange={() => updateAttributes({ width: value })}
                />
                {widthLabel(value)}
              </label>
            ))}
          </fieldset>
          <input
            className={richTextClassNames.imageCaptionField}
            type="text"
            value={caption}
            maxLength={RICH_TEXT_CAPTION_MAX}
            placeholder={labels.imageCaption}
            aria-label={labels.imageCaption}
            // Поле `type="text"` срезает только переводы строки: табуляцию,
            // U+2028/2029 и U+FEFF из буфера белый список не примет — правка
            // выключилась бы при следующем открытии.
            onChange={(event) =>
              updateAttributes({ caption: cleanText(event.target.value, false) || null })
            }
          />
        </div>
      ) : caption ? (
        <figcaption className={richTextClassNames.imageCaption}>{caption}</figcaption>
      ) : null}
    </NodeViewWrapper>
  );
};
