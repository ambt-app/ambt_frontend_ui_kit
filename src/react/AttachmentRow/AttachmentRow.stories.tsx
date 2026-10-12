import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Banner } from '../Banner';
import { UploadZone } from '../UploadZone';
import { AttachmentRow } from './AttachmentRow';

const noop = (): void => undefined;

/** Блок «Вложения» страницы (WK-10): заголовок — продукта, строки — кита. */
const Attachments = ({ edit, narrow }: { edit: boolean; narrow: boolean }) => (
  <section aria-label="Вложения" style={{ width: narrow ? 343 : 720 }}>
    <h2
      style={{
        margin: '0 0 4px',
        fontFamily: 'var(--fl)',
        fontWeight: 'var(--flw)' as unknown as number,
        fontSize: 11,
        letterSpacing: '.12em',
        textTransform: 'uppercase',
        color: 'var(--sub)',
      }}
    >
      Вложения · 3
    </h2>
    <ul style={{ margin: 0, padding: 0 }}>
      <AttachmentRow
        name="svc-tracker-архитектура.pdf"
        meta="2,4 МБ · К. Кузнецова · 2 окт"
        action={{
          label: 'Открыть',
          ariaLabel: 'Открыть svc-tracker-архитектура.pdf',
          href: '#pdf',
        }}
        deleteLabel="Удалить"
        deleteAriaLabel="Удалить svc-tracker-архитектура.pdf"
        onDelete={edit && !narrow ? noop : undefined}
      />
      <AttachmentRow
        name="схема-потоков.png"
        meta="640 КБ · Т. Алиев · вчера, 18:10"
        action={{ label: 'Открыть', ariaLabel: 'Открыть схема-потоков.png', onClick: noop }}
        deleteLabel="Удалить"
        onDelete={edit && !narrow ? noop : undefined}
      />
      <AttachmentRow
        name="метрики-svc-tracker-сентябрь.xlsx"
        meta="88 КБ · Д. Соколова · 30 сен"
        action={{ label: 'Скачать', ariaLabel: 'Скачать метрики', href: '#xlsx', download: true }}
        deleteLabel="Удалить"
        onDelete={edit && !narrow ? noop : undefined}
      />
      {edit && !narrow ? (
        <>
          <AttachmentRow
            name="требования-к-шлюзу-авторизации-версия-3-согласовано.docx"
            status="uploading"
            progress={64}
            progressText="1,1 МБ · 64 %"
            progressLabel="Загрузка требования-к-шлюзу-авторизации-версия-3-согласовано.docx"
            cancelLabel="Отменить"
            onCancel={noop}
          />
          <AttachmentRow
            name="логи-стенда-07-10.zip"
            status="error"
            errorText="Не загрузился"
            retryLabel="Повторить"
            onRetry={noop}
            cancelLabel="Отменить"
            onCancel={noop}
          />
        </>
      ) : null}
    </ul>
    {edit ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {narrow ? null : (
          <Banner tone="danger" icon="!" description="Файл больше 50 МБ: presentation.mov" />
        )}
        <UploadZone
          text="Перетащите файлы сюда или"
          actionText="выберите"
          unavailable={narrow}
          unavailableText="Добавить файл можно с компьютера"
          onFiles={noop}
        />
      </div>
    ) : null}
  </section>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Attachments> = {
  title: 'UI/AttachmentRow',
  component: Attachments,
  parameters: { layout: 'padded' },
  args: { edit: false, narrow: false },
};

export default meta;

type Story = StoryObj<typeof Attachments>;

/** K-22, WK-10.1: чтение — мета и «Открыть» / «Скачать». */
export const Reading: Story = {};

/** WK-10.2…10.7: правка — «Удалить», загрузка, сбой, отказ над зоной. */
export const Editing: Story = { args: { edit: true } };

/** WK-12.10: 375 — без «Удалить» и загрузки, вместо зоны строка с замком. */
export const Narrow: Story = { args: { edit: true, narrow: true } };
