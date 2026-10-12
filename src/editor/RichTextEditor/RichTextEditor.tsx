import { Banner, MentionSuggest, type MentionSuggestHandle } from '@ambt-app/ui-kit/react';
import { EditorContent, useEditor } from '@tiptap/react';
import { type FC, useEffect, useMemo, useRef, useState } from 'react';
import { checkRichTextDocument, type RichTextJSON, resolveRichTextView } from '../../core/RichText';
import { RICH_TEXT_DEFAULT_LABELS, RichTextContext, type RichTextContextValue } from './context';
import { createRichTextExtensions, type RichTextMentionBridge } from './extensions';
import type { RichTextMentionProps } from './extensions/mention';
import type { RichTextEditorProps } from './model/types';

type MentionState = Pick<RichTextMentionProps, 'clientRect' | 'command'>;

/**
 * Оформленный текст вики (K-29; ADR-067, решения 6 и 7): TipTap 3 в подпути
 * `./editor`, только React. Чтение — тот же компонент с `editable={false}`.
 *
 * Документ вне схемы (`enableContentCheck`) не обрезается молча: TipTap
 * открывает пустой документ, поэтому правка выключается, `onChange` молчит —
 * иначе пустой документ записался бы поверх настоящего — и над полем сбой.
 *
 * Кит не ходит в API: имена людей, сводки задач, адреса картинок и выдачу
 * упоминаний передаёт потребитель.
 */
export const RichTextEditor: FC<RichTextEditorProps> = ({
  content,
  label,
  editable = true,
  onChange,
  errorTitle = 'Could not open the document',
  errorText = 'It contains blocks this version cannot show. Nothing was changed.',
  resolvePerson,
  resolveTask,
  resolveImage,
  onOpenImage,
  onMentionQuery,
  mentionOptions = [],
  mentionStatus,
  labels: labelsProp,
  className,
  ...rest
}) => {
  const [invalid, setInvalid] = useState(false);
  const [mention, setMention] = useState<MentionState | null>(null);
  const suggest = useRef<MentionSuggestHandle>(null);
  const view = resolveRichTextView({ editable, invalid, className });
  const latest = useRef({ onChange, onMentionQuery, invalid });
  latest.current = { onChange, onMentionQuery, invalid };

  // Подсказка TipTap живёт в плагине, состояние подсказки — здесь.
  const bridge = useRef<RichTextMentionBridge | null>(null);
  bridge.current = {
    start: ({ clientRect, command, query }) => {
      setMention({ clientRect, command });
      latest.current.onMentionQuery?.(query);
    },
    update: ({ clientRect, command, query }) => {
      setMention({ clientRect, command });
      latest.current.onMentionQuery?.(query);
    },
    exit: () => {
      setMention(null);
      latest.current.onMentionQuery?.(null);
    },
    keyDown: (event) => suggest.current?.onKeyDown(event) ?? false,
  };
  const extensions = useMemo(() => createRichTextExtensions(bridge), []);

  const editor = useEditor({
    extensions,
    content,
    editable: view.editable,
    enableContentCheck: true,
    onContentError: () => setInvalid(true),
    // `enableContentCheck` ловит только чужие узлы и метки. Атрибуты (адрес
    // ссылки, id упоминания, уровень заголовка) сверяются с белым списком
    // решения 6 целиком: документ с нарушением — тот же сбой без правки.
    onCreate: ({ editor: created }) => {
      if (checkRichTextDocument(created.getJSON() as RichTextJSON).length > 0) {
        setInvalid(true);
      }
    },
    editorProps: {
      attributes: {
        class: view.contentClassName,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
      },
    },
    onUpdate: ({ editor: current, transaction }) => {
      if (latest.current.invalid || !transaction.docChanged) {
        return;
      }
      latest.current.onChange?.(current.getJSON());
    },
  });

  useEffect(() => {
    editor?.setEditable(view.editable, false);
  }, [editor, view.editable]);

  const labels = useMemo(() => ({ ...RICH_TEXT_DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const context = useMemo<RichTextContextValue>(
    () => ({ resolvePerson, resolveTask, resolveImage, onOpenImage, labels }),
    [resolvePerson, resolveTask, resolveImage, onOpenImage, labels],
  );

  const anchor = useMemo(
    () =>
      editor && mention
        ? { element: editor.view.dom, getRect: () => mention.clientRect?.() ?? null }
        : null,
    [editor, mention],
  );

  return (
    <RichTextContext.Provider value={context}>
      <div {...rest} className={view.rootClassName}>
        {view.showError ? (
          <Banner className={view.errorClassName} tone="danger" title={errorTitle}>
            {errorText}
          </Banner>
        ) : null}
        <EditorContent editor={editor} />
        {view.editable ? (
          <MentionSuggest
            ref={suggest}
            open={mention !== null}
            anchor={anchor}
            options={mentionOptions}
            status={mentionStatus}
            label={labels.mentionList}
            emptyText={labels.mentionEmpty}
            loadingText={labels.mentionLoading}
            errorText={labels.mentionError}
            onSelect={(option) => mention?.command({ id: option.value })}
            onClose={() => setMention(null)}
          />
        ) : null}
      </div>
    </RichTextContext.Provider>
  );
};
