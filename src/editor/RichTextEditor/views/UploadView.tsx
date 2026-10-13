import { Button, ProgressBar } from '@ambt-app/ui-kit/react';
import { richTextClassNames } from '../../../core/RichText';
import type { RichTextLabels } from '../model/types';

export interface RichTextUpload {
  id: string;
  file: File;
  status: 'uploading' | 'error';
  /** 0–100. */
  progress: number;
}

export interface UploadViewProps {
  upload: RichTextUpload;
  labels: RichTextLabels;
  onCancel: () => void;
  onRetry: () => void;
}

/**
 * Место загрузки картинки (`WikiEditBits`, `img-uploading` / `img-error`;
 * WK-15.1…15.2): штриховка 240 с именем файла; загрузка — полоса 6 и «64 %» с
 * «Отменить», сбой — рамка --err, «Не загрузилась» и «Повторить» на месте.
 */
export const UploadView = ({ upload, labels, onCancel, onRetry }: UploadViewProps) => {
  const failed = upload.status === 'error';
  return (
    <figure className={richTextClassNames.image} contentEditable={false}>
      <div
        className={[richTextClassNames.upload, failed ? richTextClassNames.uploadFailed : null]
          .filter(Boolean)
          .join(' ')}
      >
        <span className={richTextClassNames.uploadName}>{upload.file.name}</span>
        {failed ? (
          <>
            <span className={richTextClassNames.uploadError} role="alert">
              {labels.imageFailed}
            </span>
            <Button type="button" variant="secondary" size="small" onClick={onRetry}>
              {labels.imageRetry}
            </Button>
          </>
        ) : (
          <span className={richTextClassNames.uploadProgress}>
            <ProgressBar
              className={richTextClassNames.uploadBar}
              value={upload.progress}
              size={6}
              aria-label={labels.imageUploading}
            />
            <span
              className={richTextClassNames.uploadPercent}
            >{`${Math.round(upload.progress)} %`}</span>
            <button type="button" className={richTextClassNames.uploadCancel} onClick={onCancel}>
              {labels.imageCancel}
            </button>
          </span>
        )}
      </div>
    </figure>
  );
};
