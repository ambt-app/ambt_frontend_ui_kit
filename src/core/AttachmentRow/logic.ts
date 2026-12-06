import { attachmentRowClassNames } from './classNames';
import type {
  AttachmentKind,
  AttachmentKindInput,
  AttachmentNameParts,
  AttachmentRowView,
  AttachmentRowViewInput,
} from './model/types';

/**
 * Строка вложения страницы вики (K-22; `WikiDoc.dc.html` :73–102, WK-10.1…10.10):
 * иконка по виду файла, имя с обрезкой посередине, мета «размер · кто ·
 * когда» и действие; загрузка — полоса с «Отменить», сбой — «Не загрузился»,
 * «Повторить», «Отменить». Размер, автора и дату форматирует потребитель.
 */

const EXTENSIONS: Record<Exclude<AttachmentKind, 'image' | 'other'>, readonly string[]> = {
  pdf: ['pdf'],
  doc: ['doc', 'docx', 'odt', 'rtf'],
  sheet: ['xls', 'xlsx', 'ods', 'csv'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz'],
};

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'svg', 'heic'];

/** Расширение без точки в нижнем регистре; нет — пустая строка. */
const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
};

/**
 * Вид файла для иконки. Таблицы в макете нет — вид вписан в данные кадров
 * (`.pdf`, `.png`, `.docx`, `.xlsx`, `.zip`, `.sql`), правило здесь: MIME
 * `application/pdf` и `image/*` точнее расширения, остальное — по расширению;
 * незнакомое — `other`.
 */
export const resolveAttachmentKind = ({ name, mime }: AttachmentKindInput): AttachmentKind => {
  const type = mime?.toLowerCase() ?? '';
  if (type === 'application/pdf') {
    return 'pdf';
  }
  if (type.startsWith('image/')) {
    return 'image';
  }
  const ext = extensionOf(name);
  if (IMAGE_EXTENSIONS.includes(ext)) {
    return 'image';
  }
  for (const [kind, list] of Object.entries(EXTENSIONS) as [AttachmentKind, readonly string[]][]) {
    if (list.includes(ext)) {
      return kind;
    }
  }
  return 'other';
};

/** Хвост имени, который виден всегда: девять знаков, как в макете (`WikiDoc` :228). */
export const ATTACHMENT_NAME_TAIL = 9;

/**
 * Имя для обрезки посередине: «svc-tracker-архите» + «ктура.pdf». Хвост —
 * последние девять знаков, но не короче расширения с точкой: длинное расширение
 * не режется. Делится по кодовым точкам, а не по половинкам суррогатных пар.
 */
export const splitAttachmentName = (
  name: string,
  tailLength: number = ATTACHMENT_NAME_TAIL,
): AttachmentNameParts => {
  const chars = Array.from(name);
  const ext = extensionOf(name);
  const keep = Math.max(tailLength, ext ? Array.from(ext).length + 1 : 0);
  const cut = Math.max(0, chars.length - keep);
  return { head: chars.slice(0, cut).join(''), tail: chars.slice(cut).join('') };
};

export const resolveAttachmentRowView = ({
  status = 'ready',
  density = 'default',
  sheet = false,
  className,
}: AttachmentRowViewInput): AttachmentRowView => ({
  rootClassName: [
    attachmentRowClassNames.root,
    (status === 'uploading' || status === 'queued') && attachmentRowClassNames.uploading,
    status === 'error' && attachmentRowClassNames.error,
    density === 'compact' && attachmentRowClassNames.compact,
    sheet && attachmentRowClassNames.sheet,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconClassName: attachmentRowClassNames.icon,
  bodyClassName: attachmentRowClassNames.body,
  nameClassName: attachmentRowClassNames.name,
  headClassName: attachmentRowClassNames.head,
  tailClassName: attachmentRowClassNames.tail,
  fullNameClassName: attachmentRowClassNames.fullName,
  metaClassName: attachmentRowClassNames.meta,
  progressClassName: attachmentRowClassNames.progress,
  progressTextClassName: attachmentRowClassNames.progressText,
  errorClassName: attachmentRowClassNames.errorText,
  actionsClassName: attachmentRowClassNames.actions,
  nameLinkClassName: attachmentRowClassNames.nameLink,
  namedClassName: attachmentRowClassNames.named,
  originClassName: attachmentRowClassNames.origin,
  moreClassName: attachmentRowClassNames.more,
  showMeta: status === 'ready',
  showProgress: status === 'uploading' || status === 'queued',
  showError: status === 'error',
});
