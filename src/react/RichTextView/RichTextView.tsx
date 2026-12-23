import { DeletedIcon } from '@ambt-app/icons/react';
import { type FC, Fragment, type MouseEvent, type ReactNode, useMemo } from 'react';
import { isPlainBreadcrumbClick } from '../../core/Breadcrumbs/logic';
import {
  isRichTextLinkHref,
  type RichTextJSON,
  type RichTextMarkJSON,
  resolveRichTextHeadingTag,
  resolveRichTextView,
  richTextClassNames,
  richTextTaskItems,
} from '../../core/RichText';
import { MessageChip } from '../MessageChip';
import { TaskChip } from '../TaskChip';
import { WikiPageChip } from '../WikiPageChip';
import type { RichTextViewLabels, RichTextViewProps } from './model/types';

const DEFAULT_LABELS: RichTextViewLabels = {
  formerPerson: 'Former member',
  deletedDepartment: 'Deleted department',
  channelMention: 'channel',
  codeBlock: 'Code block',
  emptyTaskItem: 'Empty item',
  imageMissing: 'Image deleted',
  openImage: 'Open image',
};

type Context = Omit<
  RichTextViewProps,
  'content' | 'labels' | 'profile' | 'className' | 'ownBubble'
> & {
  labels: RichTextViewLabels;
  /** Номер пункта чек-листа по узлу — порядок обхода, как у `richTextTaskItems`. */
  itemIndex: Map<RichTextJSON, number>;
  itemText: readonly string[];
};

const children = (node: RichTextJSON): readonly RichTextJSON[] => node.content ?? [];
const hasMark = (node: RichTextJSON, type: string): boolean =>
  (node.marks ?? []).some((mark) => mark.type === type);
const linkOf = (node: RichTextJSON): RichTextMarkJSON | undefined =>
  node.marks?.find((mark) => mark.type === 'link');

/** Текст с метками: код внутри, жирный снаружи — как у редактора. */
const markText = (node: RichTextJSON, key: number): ReactNode => {
  let out: ReactNode = node.text ?? '';
  if (hasMark(node, 'code')) {
    out = <code>{out}</code>;
  }
  if (hasMark(node, 'strike')) {
    out = <s>{out}</s>;
  }
  if (hasMark(node, 'italic')) {
    out = <em>{out}</em>;
  }
  if (hasMark(node, 'bold')) {
    out = <strong>{out}</strong>;
  }
  return <Fragment key={key}>{out}</Fragment>;
};

/** Упоминание `@[uuid]`: ссылка, кнопка или текст — как `MentionView` редактора. */
const Mention: FC<{ id: string; inLink: boolean; ctx: Context }> = ({ id, inLink, ctx }) => {
  const person = ctx.resolvePerson?.(id) ?? null;
  const former = person === null || person.former === true;
  const text = `@${former ? ctx.labels.formerPerson : person.label}`;
  const href = former ? undefined : person.href;
  const { onOpenPerson } = ctx;
  const clickable = !former && !inLink && (Boolean(href) || Boolean(onOpenPerson));
  const className = [
    richTextClassNames.mention,
    former ? richTextClassNames.mentionFormer : null,
    clickable ? richTextClassNames.mentionLink : null,
    !former && person.self === true ? richTextClassNames.mentionSelf : null,
  ]
    .filter(Boolean)
    .join(' ');
  const onLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (onOpenPerson && isPlainBreadcrumbClick(event)) {
      event.preventDefault();
      onOpenPerson(id);
    }
  };
  return (
    <span data-mention-id={id}>
      {clickable && href ? (
        <a className={className} href={href} aria-label={person?.ariaLabel} onClick={onLinkClick}>
          {text}
        </a>
      ) : clickable && onOpenPerson ? (
        <button
          type="button"
          className={className}
          aria-label={person?.ariaLabel}
          onClick={() => onOpenPerson(id)}
        >
          {text}
        </button>
      ) : (
        <span className={className}>{text}</span>
      )}
    </span>
  );
};

/**
 * Упоминание отдела `@[dept:<uuid>]` (ADR-104): кнопка со списком участников или текст. Отдела нет —
 * «@Удалённый отдел» на --s2, без перехода.
 */
const DepartmentMention: FC<{ id: string; inLink: boolean; ctx: Context }> = ({
  id,
  inLink,
  ctx,
}) => {
  const department = ctx.resolveDepartment?.(id) ?? null;
  const deleted = department === null || department.deleted === true;
  const text = `@${deleted ? ctx.labels.deletedDepartment : department.label}`;
  const { onOpenDepartment } = ctx;
  const clickable = !deleted && !inLink && Boolean(onOpenDepartment);
  const className = [
    richTextClassNames.mention,
    deleted ? richTextClassNames.mentionFormer : null,
    clickable ? richTextClassNames.mentionLink : null,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span data-department-id={id}>
      {clickable && onOpenDepartment ? (
        <button
          type="button"
          className={className}
          aria-label={department?.ariaLabel}
          onClick={(event) => onOpenDepartment(id, event.currentTarget)}
        >
          {text}
        </button>
      ) : (
        <span className={className}>{text}</span>
      )}
    </span>
  );
};

/** Строчный узел. `inLink` — под меткой ссылки: чипы и упоминания — текстом. */
const inlineNode = (node: RichTextJSON, key: number, ctx: Context, inLink: boolean): ReactNode => {
  switch (node.type) {
    case 'text':
      return markText(node, key);
    case 'hardBreak':
      return <br key={key} />;
    case 'mention':
      return <Mention key={key} id={String(node.attrs?.id ?? '')} inLink={inLink} ctx={ctx} />;
    case 'departmentMention':
      return (
        <DepartmentMention key={key} id={String(node.attrs?.id ?? '')} inLink={inLink} ctx={ctx} />
      );
    case 'channelMention':
      return (
        <span key={key} data-channel-mention="">
          <span className={richTextClassNames.mention}>{`@${ctx.labels.channelMention}`}</span>
        </span>
      );
    case 'taskRef': {
      const taskKey = String(node.attrs?.key ?? '');
      // Ключ в ссылке или коде — текст: так его хранит каноническая форма.
      const task = inLink || hasMark(node, 'code') ? null : (ctx.resolveTask?.(taskKey) ?? null);
      return (
        <span key={key} className={richTextClassNames.taskRef} data-task-key={taskKey}>
          {task === null ? taskKey : <TaskChip {...task} taskKey={taskKey} />}
        </span>
      );
    }
    case 'pageRef': {
      const number = String(node.attrs?.number ?? '');
      const page = inLink || hasMark(node, 'code') ? null : (ctx.resolvePage?.(number) ?? null);
      return (
        <span key={key} className={richTextClassNames.pageRef} data-page-number={number}>
          {page === null ? `[[wiki:${number}]]` : <WikiPageChip {...page} number={number} />}
        </span>
      );
    }
    case 'messageRef': {
      const id = String(node.attrs?.id ?? '');
      const message = inLink || hasMark(node, 'code') ? null : (ctx.resolveMessage?.(id) ?? null);
      return (
        <span key={key} className={richTextClassNames.messageRef} data-message-id={id}>
          {message === null ? `[[chat:${id}]]` : <MessageChip {...message} />}
        </span>
      );
    }
    default:
      return null;
  }
};

/**
 * Строчное содержимое: подряд идущие узлы под одной ссылкой — один `<a>`.
 * Адрес не http(s) — текст без ссылки (ADR-064, решение 12).
 */
const inline = (nodes: readonly RichTextJSON[], ctx: Context): ReactNode[] => {
  const out: ReactNode[] = [];
  let index = 0;
  while (index < nodes.length) {
    const node = nodes[index] as RichTextJSON;
    const href = linkOf(node)?.attrs?.href;
    if (href === undefined) {
      out.push(inlineNode(node, index, ctx, false));
      index += 1;
      continue;
    }
    const start = index;
    const run: ReactNode[] = [];
    while (index < nodes.length && linkOf(nodes[index] as RichTextJSON)?.attrs?.href === href) {
      run.push(inlineNode(nodes[index] as RichTextJSON, index, ctx, true));
      index += 1;
    }
    out.push(
      isRichTextLinkHref(href) ? (
        <a key={`link-${start}`} href={href} target="_blank" rel="noopener noreferrer">
          {run}
        </a>
      ) : (
        <span key={`link-${start}`}>{run}</span>
      ),
    );
  }
  return out;
};

const paragraph = (node: RichTextJSON, key: number, ctx: Context): ReactNode => (
  <p key={key}>{inline(children(node), ctx)}</p>
);

const taskItem = (node: RichTextJSON, key: number, ctx: Context): ReactNode => {
  const index = ctx.itemIndex.get(node) ?? -1;
  const text = ctx.itemText[index] ?? '';
  const checked = node.attrs?.checked === true;
  const mode = ctx.taskItems ?? (ctx.onToggleTaskItem ? 'interactive' : 'readOnly');
  const locked = mode !== 'interactive';
  // Перенос строки пункта в имени флажка — пробел: имя читается одной фразой.
  // Пустой пункт (текст ещё не ввели) — «Пустой пункт 5» по номеру в документе:
  // флажок без имени скринридер читал бы без контекста.
  const label = text.replace(/\s*\n\s*/g, ' ') || `${ctx.labels.emptyTaskItem} ${index + 1}`;
  const name = [label, locked ? ctx.taskItemsNote : undefined].filter(Boolean).join(' · ');
  return (
    <li key={key} data-type="taskItem" data-checked={checked ? 'true' : 'false'}>
      <label>
        <input
          type="checkbox"
          className={
            mode === 'readOnly'
              ? richTextClassNames.checkReadOnly
              : mode === 'disabled'
                ? richTextClassNames.checkDisabled
                : undefined
          }
          checked={checked}
          aria-label={name}
          // Не отмечается — `aria-disabled`, а не `disabled`: флажок остаётся в
          // обходе Tab и читает, почему его не отметить (`taskItemsNote`).
          aria-disabled={locked ? true : undefined}
          // Без `preventDefault`: у управляемого флажка React сам вернёт
          // состояние, а отменённый щелчок он рисовал бы перевёрнутым.
          onChange={
            locked
              ? () => undefined
              : (event) => ctx.onToggleTaskItem?.(index, event.target.checked, text)
          }
        />
        <span />
      </label>
      <div>{children(node).map((child, i) => paragraph(child, i, ctx))}</div>
    </li>
  );
};

const listItem = (node: RichTextJSON, key: number, ctx: Context): ReactNode => (
  <li key={key}>{children(node).map((child, i) => block(child, i, ctx))}</li>
);

/**
 * Картинка (ADR-090, решение 7): разметка и классы — как у `ImageView`
 * редактора в чтении. Файла нет — «Картинка удалена» без `<img>` и без
 * запроса; подпись остаётся.
 */
const image = (node: RichTextJSON, key: number, ctx: Context): ReactNode => {
  const attachmentId = typeof node.attrs?.attachmentId === 'string' ? node.attrs.attachmentId : '';
  const caption = typeof node.attrs?.caption === 'string' ? node.attrs.caption : '';
  const small = node.attrs?.width === 'small';
  const file = attachmentId ? (ctx.resolveImage?.(attachmentId) ?? null) : null;
  const { onOpenImage } = ctx;
  const name = file
    ? [`${ctx.labels.openImage} ${file.name}`, caption].filter(Boolean).join(' · ')
    : '';
  return (
    <figure
      key={key}
      className={[richTextClassNames.image, small ? richTextClassNames.imageSmall : null]
        .filter(Boolean)
        .join(' ')}
      data-attachment-id={attachmentId}
    >
      <div className={richTextClassNames.imageBox}>
        {file === null ? (
          <span
            className={richTextClassNames.imageMissing}
            role="img"
            aria-label={ctx.labels.imageMissing}
          >
            <DeletedIcon className={richTextClassNames.imageMissingIcon} aria-hidden />
            {ctx.labels.imageMissing}
          </span>
        ) : onOpenImage ? (
          <button
            type="button"
            className={richTextClassNames.imagePicture}
            aria-label={name}
            onClick={() => onOpenImage(attachmentId)}
          >
            <img src={file.src} alt="" loading="lazy" />
          </button>
        ) : (
          <img
            className={richTextClassNames.imagePicture}
            src={file.src}
            alt={caption || file.name}
            loading="lazy"
          />
        )}
      </div>
      {caption ? (
        <figcaption className={richTextClassNames.imageCaption}>{caption}</figcaption>
      ) : null}
    </figure>
  );
};

const tableCell = (node: RichTextJSON, key: number, ctx: Context): ReactNode => {
  const content = children(node).map((child, i) => paragraph(child, i, ctx));
  return node.type === 'tableHeader' ? <th key={key}>{content}</th> : <td key={key}>{content}</td>;
};

const block = (node: RichTextJSON, key: number, ctx: Context): ReactNode => {
  switch (node.type) {
    case 'paragraph':
      return paragraph(node, key, ctx);
    case 'heading': {
      const level = node.attrs?.level === 2 ? 2 : node.attrs?.level === 3 ? 3 : 1;
      const Tag = resolveRichTextHeadingTag(level);
      return <Tag key={key}>{inline(children(node), ctx)}</Tag>;
    }
    case 'bulletList':
      return <ul key={key}>{children(node).map((item, i) => listItem(item, i, ctx))}</ul>;
    case 'orderedList': {
      const start = typeof node.attrs?.start === 'number' ? node.attrs.start : 1;
      return (
        <ol key={key} start={start}>
          {children(node).map((item, i) => listItem(item, i, ctx))}
        </ol>
      );
    }
    case 'taskList':
      return (
        <ul key={key} data-type="taskList">
          {children(node).map((item, i) => taskItem(item, i, ctx))}
        </ul>
      );
    case 'blockquote':
      return (
        <blockquote key={key}>{children(node).map((child, i) => block(child, i, ctx))}</blockquote>
      );
    case 'codeBlock':
      return (
        // Длинная строка прокручивается вбок — область с фокусом (WCAG 2.1.1),
        // как блок кода редактора в чтении.
        // biome-ignore lint/a11y/noNoninteractiveTabindex: прокрутка вбок с клавиатуры
        // biome-ignore lint/a11y/useSemanticElements: тот же `pre`, что у редактора в чтении
        <pre key={key} tabIndex={0} role="region" aria-label={ctx.labels.codeBlock}>
          <code>{children(node).map((child) => child.text ?? '')}</code>
        </pre>
      );
    case 'horizontalRule':
      return <hr key={key} />;
    case 'table':
      return (
        <div key={key} className="tableWrapper">
          <table>
            <tbody>
              {children(node).map((row, r) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: строки документа без id
                <tr key={r}>{children(row).map((cell, c) => tableCell(cell, c, ctx))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'image':
      return image(node, key, ctx);
    default:
      // Чужие узлы — не для показа.
      return null;
  }
};

/**
 * Показ оформленного текста без редактора (K-55; ADR-078, решение 9): обходит
 * документ и строит элементы React — без TipTap и без вставки HTML. Классы и
 * теги — те же, что у `RichTextEditor` в чтении, вид совпадает. Флажки
 * чек-листа отмечаются, если передан `onToggleTaskItem`; чипы людей, задач и
 * страниц — те же компоненты кита по `resolvePerson`, `resolveTask`,
 * `resolvePage`; картинки — по `resolveImage` (ADR-090, решение 7), файла нет —
 * «Картинка удалена».
 */
export const RichTextView: FC<RichTextViewProps> = ({
  content,
  profile = 'wiki',
  resolvePerson,
  resolveDepartment,
  onOpenDepartment,
  resolveTask,
  resolvePage,
  resolveMessage,
  resolveImage,
  onOpenImage,
  onOpenPerson,
  onToggleTaskItem,
  taskItems,
  taskItemsNote,
  labels,
  ownBubble,
  className,
  ...rest
}) => {
  const view = resolveRichTextView({
    editable: false,
    invalid: false,
    className,
    profile,
    ownBubble,
  });
  const { itemIndex, itemText } = useMemo(() => {
    const indexes = new Map<RichTextJSON, number>();
    const walk = (node: RichTextJSON): void => {
      if (node.type === 'taskItem') {
        indexes.set(node, indexes.size);
        return;
      }
      children(node).forEach(walk);
    };
    if (content) {
      walk(content);
    }
    return {
      itemIndex: indexes,
      itemText: content ? richTextTaskItems(content).map((item) => item.text) : [],
    };
  }, [content]);
  const ctx: Context = {
    resolvePerson,
    resolveDepartment,
    onOpenDepartment,
    resolveTask,
    resolvePage,
    resolveMessage,
    resolveImage,
    onOpenImage,
    onOpenPerson,
    onToggleTaskItem,
    taskItems,
    taskItemsNote,
    labels: { ...DEFAULT_LABELS, ...labels },
    itemIndex,
    itemText,
  };
  return (
    <div {...rest} className={view.rootClassName}>
      <div className={view.contentClassName}>
        {content ? children(content).map((node, i) => block(node, i, ctx)) : null}
      </div>
    </div>
  );
};
