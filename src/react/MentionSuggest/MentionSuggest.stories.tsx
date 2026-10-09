import { useLayoutEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { MentionOption, MentionSuggestStatus } from '../../core';
import { Textarea } from '../Textarea';
import { MentionSuggest } from './MentionSuggest';

const PEOPLE: MentionOption[] = [
  { value: 'u1', label: 'Д. Соколова', hint: 'd.sokolova@taiga.team', initials: 'ДС' },
  { value: 'u2', label: 'А. Соколов', hint: 'a.sokolov@taiga.team', initials: 'АС' },
  { value: 'u3', label: 'К. Кузнецова', hint: 'k.kuznetsova@taiga.team', initials: 'КК' },
  { value: 'u4', label: 'Т. Алиев', hint: 't.aliev@taiga.team', initials: 'ТА' },
  { value: 'u5', label: 'Е. Васильева', hint: 'e.vasileva@taiga.team', initials: 'ЕВ' },
  { value: 'u6', label: 'М. Орлов', hint: 'm.orlov@taiga.team', initials: 'МО' },
];

interface DemoProps {
  status?: MentionSuggestStatus;
  people?: MentionOption[];
  presentation?: 'auto' | 'panel' | 'sheet';
}

/**
 * Поле комментария внизу шторки (NF-07.5): «@» открывает подсказку, набранное
 * после него фильтрует по имени и почте. Разбор «@» и формат упоминания —
 * дело трекера, здесь он нарочно простой: имя вставляется текстом.
 */
const Composer = ({ status = 'ready', people = PEOPLE, presentation = 'auto' }: DemoProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [field, setField] = useState<HTMLTextAreaElement | null>(null);
  const [value, setValue] = useState('Посмотрю конфиг после обеда, ');
  const [at, setAt] = useState<number | null>(null);

  useLayoutEffect(() => {
    setField(boxRef.current?.querySelector('textarea') ?? null);
  }, []);

  const query = at === null ? '' : value.slice(at + 1).toLowerCase();
  const options = people.filter(
    (person) =>
      person.label.toLowerCase().includes(query) || person.hint?.toLowerCase().includes(query),
  );

  return (
    <div
      ref={boxRef}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: '12px 30px',
        borderTop: 'var(--bw) solid var(--line)',
      }}
    >
      <Textarea
        aria-label="Комментарий"
        rows={2}
        value={value}
        placeholder="Написать комментарий…"
        onChange={(event) => {
          const next = event.target.value;
          const caret = event.target.selectionStart ?? next.length;
          const start = next.lastIndexOf('@', caret - 1);
          const fragment = start < 0 ? '' : next.slice(start + 1, caret);
          setValue(next);
          setAt(start >= 0 && !/\s/.test(fragment) ? start : null);
        }}
      />
      <MentionSuggest
        open={at !== null}
        anchor={field}
        caretIndex={at ?? 0}
        options={options}
        status={status}
        presentation={presentation}
        label="Упомянуть участника"
        emptyText="Никого не нашли. Человек появится здесь, когда впервые откроет трекер"
        errorText="Список участников не загрузился — упомянуть можно позже"
        loadingText="Загрузка…"
        onSelect={(option) => {
          if (at !== null) {
            setValue(`${value.slice(0, at)}@${option.label} `);
          }
          setAt(null);
        }}
        onClose={() => setAt(null)}
      />
    </div>
  );
};

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Composer> = {
  title: 'UI/MentionSuggest',
  component: Composer,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ position: 'relative', height: '100vh' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Composer>;

/** K-14: наберите «@» — подсказка у каретки, стрелки, Enter и Tab выбирают, Esc закрывает. */
export const Default: Story = {};

/** NF-07.5: на 375 подсказка над полем во всю ширину, строки 44. */
export const Narrow: Story = { args: { presentation: 'sheet' } };

/** NF-07.16: никого не нашли. */
export const Empty: Story = { args: { people: [] } };

/** NF-07.17: справочник не загрузился. */
export const LoadError: Story = { args: { status: 'error' } };

/** Справочник ещё грузится (макетом не задано, решение L3-21). */
export const Loading: Story = { args: { status: 'loading' } };
