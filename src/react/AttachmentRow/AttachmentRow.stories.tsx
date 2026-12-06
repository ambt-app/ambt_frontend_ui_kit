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

/** Блок «Вложения» шторки задачи (NF-30.1…30.6): строки кита, заголовок и «+ Файл» — ремоута. */
const TaskAttachments = ({ narrow, comment }: { narrow: boolean; comment: boolean }) => {
  const presentation = narrow ? 'sheet' : 'panel';
  const more = (name: string) => ({
    onMore: noop,
    moreLabel: `Действия с файлом «${name}»`,
  });
  const origin = (name: string) => ({
    label: 'из комментария',
    ariaLabel: `из комментария — перейти к комментарию с файлом ${name}`,
    href: '#comment',
  });
  if (comment) {
    return (
      <ul style={{ margin: 0, padding: 0, width: narrow ? 343 : 620 }}>
        <AttachmentRow
          density="compact"
          presentation={presentation}
          name="логи-прокси-04-10.zip"
          meta="18,2 МБ"
          nameAction={{ ariaLabel: 'Скачать логи-прокси-04-10.zip', href: '#zip', download: true }}
          {...more('логи-прокси-04-10.zip')}
        />
        <AttachmentRow
          density="compact"
          presentation={presentation}
          name="нагрузочный-тест-вход.xlsx"
          status="uploading"
          progress={31}
          progressText="88 КБ · 31 %"
          cancelLabel="Отменить"
          onCancel={noop}
        />
        <AttachmentRow
          density="compact"
          presentation={presentation}
          name="nginx-auth-fixed.conf"
          meta="4 КБ"
          removeLabel="Убрать"
          removeAriaLabel="Убрать nginx-auth-fixed.conf"
          onRemove={noop}
        />
      </ul>
    );
  }
  return (
    <section aria-label="Вложения" style={{ width: narrow ? 343 : 700 }}>
      <ul aria-label="Файлы задачи" style={{ margin: 0, padding: 0 }}>
        <AttachmentRow
          presentation={presentation}
          name="gateway-auth-схема.pdf"
          meta="2,4 МБ · К. Кузнецова · 2 окт"
          nameAction={{
            ariaLabel: 'Открыть в новой вкладке gateway-auth-схема.pdf',
            href: '#pdf',
            target: '_blank',
            rel: 'noopener noreferrer',
          }}
          moreExpanded
          {...more('gateway-auth-схема.pdf')}
        />
        <AttachmentRow
          presentation={presentation}
          name="редирект-после-входа.png"
          meta="286 КБ · Д. Соколова · сегодня, 14:20"
          nameAction={{ ariaLabel: 'Открыть картинку редирект-после-входа.png', onClick: noop }}
          origin={origin('редирект-после-входа.png')}
          {...more('редирект-после-входа.png')}
        />
        <AttachmentRow
          presentation={presentation}
          name="требования-к-шлюзу-авторизации-версия-3-согласовано.docx"
          status="uploading"
          progress={64}
          progressText="1,1 МБ · 64 %"
          progressLabel="Загрузка требования-к-шлюзу-авторизации-версия-3-согласовано.docx"
          cancelLabel="Отменить"
          onCancel={noop}
        />
        <AttachmentRow
          presentation={presentation}
          name="логи-стенда-05-10.zip"
          status="queued"
          progressText="18,2 МБ · в очереди"
          cancelLabel="Отменить"
          onCancel={noop}
        />
        <AttachmentRow
          presentation={presentation}
          name="нагрузочный-тест-вход.xlsx"
          status="error"
          errorText="Не загрузился"
          retryLabel="Повторить"
          onRetry={noop}
          cancelLabel="Убрать"
          onCancel={noop}
        />
        <AttachmentRow
          presentation={presentation}
          name="логи-стенда-06-10.zip"
          status="error"
          errorText="Не загрузился"
          cancelLabel="Убрать"
          onCancel={noop}
        />
      </ul>
    </section>
  );
};

/** NF-30.1, 30.3, 30.4, 30.6: имя — действие, «из комментария», «…», очередь, отказ без «Повторить». */
export const TaskBlock: StoryObj<typeof TaskAttachments> = {
  render: (args) => <TaskAttachments {...args} />,
  args: { narrow: false, comment: false },
};

/** NF-30.1 · 375: строки 52, имя и мета — одна ссылка 44, «…» 44. */
export const TaskBlockNarrow: StoryObj<typeof TaskAttachments> = {
  render: (args) => <TaskAttachments {...args} />,
  args: { narrow: true, comment: false },
};

/** NF-30.9, 30.10: компактные строки под текстом комментария и черновик с «Убрать». */
export const CommentFiles: StoryObj<typeof TaskAttachments> = {
  render: (args) => <TaskAttachments {...args} />,
  args: { narrow: false, comment: true },
};
