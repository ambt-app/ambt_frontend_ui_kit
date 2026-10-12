# Эталонные фикстуры документа вики

Контракт схемы ADR-067 (решение 6): по одной фикстуре на узел и метку и сводная `all.json`.
Сняты с редактора кита (T3.5): тест `RichTextEditor/__tests__/schema.test.tsx` проверяет, что
каждая проходит белый список (`checkRichTextDocument`) и не меняется кругом
`getJSON(setContent(f))`. svc-wiki забирает их в `internal/doc` (T1.6) и сверяет со своей стороны:
`Validate(f)` и круг через Markdown.

Форма — та, что отдаёт `getJSON`: все объявленные атрибуты, `null` у пустых (`language`,
`caption`, `colwidth`), у пустого абзаца нет `content`.
