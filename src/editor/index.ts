// Вход `@ambt-app/ui-kit/editor` (ADR-067, решение 7): редактор оформленного
// текста на TipTap 3, только React. Из `./react` не реэкспортируется — TipTap не
// попадает в синглтон хоста. Компоненты кита отсюда импортируются как
// `@ambt-app/ui-kit/react`: в сборке это внешний импорт, и в Module Federation
// редактор получает копию кита от хоста, а не вторую.
export type { RichTextIssue, RichTextJSON, RichTextProfile } from '../core/RichText';
export { checkRichTextDocument } from '../core/RichText';
export type {
  RichTextDepartment,
  RichTextDocument,
  RichTextEditorProps,
  RichTextEmptyHintNode,
  RichTextEmptyHints,
  RichTextImage,
  RichTextImageWidth,
  RichTextLabels,
  RichTextMessage,
  RichTextPage,
  RichTextPerson,
  RichTextTask,
} from './RichTextEditor';
export { RichTextEditor } from './RichTextEditor';
