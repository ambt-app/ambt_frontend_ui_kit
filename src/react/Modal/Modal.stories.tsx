import { useRef, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Input } from '../Input';
import { Modal } from './Modal';

/** Текст ровно затем, чтобы содержимое не помещалось и лист было чем прокручивать. */
const LONG_TEXT = [
  'Персональный доступ выдаётся человеку, а не должности: он не наследуется отделом и не переходит вместе с переводом.',
  'Пока доступ действует, человек видит доску целиком — задачи всех участников, ленту изменений и вложения.',
  'Отозвать доступ можно в любой момент. Задачи, которые человек успел создать, остаются на доске и переходят к владельцу продукта.',
  'Срок действия задаётся датой. За сутки до конца человек получит уведомление, продлить доступ может только администратор организации.',
  'Доступ к архиву выдаётся отдельно: закрытые задачи и удалённые колонки в него не входят.',
  'История доступов хранится год. В ней видно, кто выдал, кто отозвал и по какой причине — записи не удаляются.',
  'Если человек покидает организацию, все его персональные доступы снимаются в тот же момент, включая выданные в других продуктах.',
  'Гостевые доступы работают иначе: гость видит только те задачи, в которых он назван исполнителем или наблюдателем.',
  'Ограничение по адресу почты действует на приглашения, но не на уже выданные доступы — их придётся отозвать вручную.',
  'Массовая выдача доступов доступна из вкладки отделов: там же видно, у кого доступ уже есть, чтобы не выдавать его дважды.',
];

const meta = {
  title: 'UI/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Modal>;

export default meta;

type Story = StoryObj<typeof meta>;

const noop = (): void => {};

/**
 * Диалог открыт с самого рендера: `showModal()` кладёт его в верхний слой, и
 * канвас сторибука остаётся под затемнением — это и есть проверяемое состояние.
 */
export const Default: Story = {
  args: {
    open: true,
    title: 'Исключить участника?',
    closeLabel: 'Закрыть',
    onClose: noop,
    children: <p>Он потеряет доступ к данным организации.</p>,
  },
};

/** Диалог об объекте: под именем — чем он опознаётся. */
export const WithSubtitle: Story = {
  args: {
    ...Default.args,
    title: 'А. Соколов',
    subtitle: 'a.sokolov@ambt.dev',
    children: <p>Отдел, роль и должность участника.</p>,
  },
};

export const WithActions: Story = {
  args: {
    ...Default.args,
    actions: (
      <>
        <Button variant="secondary">Отмена</Button>
        <Button variant="primary">Исключить</Button>
      </>
    ),
  },
};

/**
 * Подвал листа формы (`sheetActions="fill"`, WK-21.3, AMBT-143): на <768 кнопки
 * делят ширину поровну, высота 44, линия сверху. На десктопе — как `WithActions`.
 */
export const SheetActionsFill: Story = {
  args: {
    ...Default.args,
    title: 'Новое пространство',
    sheetActions: 'fill',
    actions: (
      <>
        <Button variant="secondary">Отмена</Button>
        <Button variant="primary">Создать пространство</Button>
      </>
    ),
  },
};

/**
 * Гард несохранённых изменений (прототип :1213–1226): ссылка-действие слева в
 * подвале — `actionsStart`, «Вернуться» и «Сохранить» справа. Текст — описанием:
 * 13.5/1.5 в 10px от заголовка (:1217). Крестик остаётся, как у любой модалки
 * кита (ADR-028): он, Esc и затемнение значат «Вернуться» — и `closeLabel`
 * говорит это скринридеру, в шапке оставаясь невидимым.
 */
export const UnsavedChanges: Story = {
  args: {
    ...Default.args,
    title: 'Сохранить изменения?',
    closeLabel: 'Вернуться к задаче',
    description:
      'В задаче DEV-14 изменено: название, описание. Если закрыть без сохранения, правки пропадут.',
    children: null,
    actionsStart: (
      <Button variant="link" tone="danger">
        Закрыть без сохранения
      </Button>
    ),
    actions: (
      <>
        <Button variant="secondary">Вернуться</Button>
        <Button variant="primary">Сохранить</Button>
      </>
    ),
  },
};

/** Ступень 480 — «Новая задача» (прототип :1230); справа от заголовка — ключ будущей задачи. */
export const Medium: Story = {
  args: {
    ...Default.args,
    size: 'medium',
    title: 'Новая задача',
    meta: 'DEV-24',
    initialFocus: 'first-field',
    children: <Input label="Название" placeholder="Что нужно сделать" />,
    actions: (
      <>
        <Button variant="secondary">Отмена</Button>
        <Button variant="primary">Создать</Button>
      </>
    ),
  },
};

/** Счётчик на лимите — мета тоном `warning` (прототип :1853). */
export const MetaWarning: Story = {
  args: {
    ...Default.args,
    size: 'wide',
    title: 'Колонки доски',
    meta: '20 из 20',
    metaTone: 'warning',
    children: <p>Достигнут предел в 20 колонок на доску.</p>,
  },
};

/**
 * Подтверждение на отправке (прототип B6 :1758–1760): заголовок `.8` (описание
 * не гаснет — ADR-034), «Закрыть» погашен, Esc и затемнение не закрывают. Кнопки подвала гасит
 * потребитель — кит их не знает.
 */
export const Busy: Story = {
  args: {
    ...Default.args,
    title: 'Архивировать доску?',
    busy: true,
    description: 'Доска «Разработка» и все её 9 задач переедут в архив.',
    children: null,
    actions: (
      <>
        <Button variant="secondary" disabled>
          Отмена
        </Button>
        <Button variant="primary" loading>
          В архив
        </Button>
      </>
    ),
  },
};

/**
 * Подпись у крестика — «Закрыть ×» кадра A2 (:1677). Умолчания у неё в ките нет:
 * без `closeText` в шапке остаётся один знак (см. остальные стори), а текст даёт
 * потребитель. Имя кнопки подпись не заменяет — его по-прежнему даёт
 * `closeLabel`, и подпись обязана в него входить (WCAG 2.5.3).
 */
export const WithCloseText: Story = {
  args: {
    ...Default.args,
    title: 'Персональные доступы',
    closeLabel: 'Закрыть',
    closeText: 'Закрыть',
    children: <p>В шапке — подпись перед знаком, как в кадре A2.</p>,
  },
};

export const Wide: Story = {
  args: {
    ...Default.args,
    size: 'wide',
    title: 'Персональные доступы',
    children: <p>Широкая панель — для форм с таблицей внутри.</p>,
  },
};

/**
 * Живой прогон: модалка закрыта, открывается кнопкой, внутри — текст, который
 * не помещается. Нужна для листа снизу: на узком канвасе видно, как заголовок
 * уезжает вместе с содержимым, как ручка раскрывает лист до потолка и как он
 * закрывается протяжкой вниз. Остальные стори открыты с рендера и жест на них
 * не прогнать — закрыв лист, его нечем открыть обратно.
 */
export const LongContent: Story = {
  args: {
    ...Default.args,
    open: false,
    title: 'Персональные доступы',
    children: null,
  },
  render: function LongContentStory(args) {
    const [open, setOpen] = useState(false);
    const close = (): void => {
      setOpen(false);
    };

    return (
      <>
        <Button
          variant="primary"
          onClick={() => {
            setOpen(true);
          }}
        >
          Открыть
        </Button>
        <Modal
          {...args}
          open={open}
          onClose={close}
          actions={
            <>
              <Button variant="secondary" onClick={close}>
                Отмена
              </Button>
              <Button variant="primary" onClick={close}>
                Сохранить
              </Button>
            </>
          }
        >
          {LONG_TEXT.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </Modal>
      </>
    );
  },
};

/**
 * Лист снизу — это та же модалка на узком экране: раскладку переключает
 * медиазапрос, поэтому отдельной стори у него нет, достаточно сузить канвас.
 */
export const Narrow: Story = {
  args: {
    ...Default.args,
    size: 'narrow',
    title: 'Отозвать ссылку?',
    children: <p>Ссылка перестанет работать сразу.</p>,
  },
};

/**
 * Замена окна — «Колонки доски» → форма колонки и обратно (прототип :2385). У
 * обоих окон `replaced`: на узком канвасе вниз не уезжает один лист, пока
 * въезжает другой. Форма возвращает фокус на кнопку строки (`returnFocus`), а
 * имя колонки обнуляется только после выезда (`onExited`) — на выезде в
 * заголовке не мелькает «Переименовать «»».
 */
export const Replacement: Story = {
  args: { ...Default.args, open: false, children: null },
  render: function ReplacementStory(args) {
    const [screen, setScreen] = useState<'none' | 'list' | 'rename'>('none');
    const [column, setColumn] = useState<string | null>(null);
    const renameRef = useRef<HTMLButtonElement>(null);

    return (
      <>
        <Button variant="primary" onClick={() => setScreen('list')}>
          Колонки доски
        </Button>
        <Modal
          {...args}
          size="wide"
          title="Колонки доски"
          meta="4 из 20"
          open={screen === 'list'}
          replaced={screen === 'rename'}
          onClose={() => setScreen('none')}
          actions={
            <Button variant="primary" onClick={() => setScreen('none')}>
              Готово
            </Button>
          }
        >
          {/* Родная кнопка: `Button` кита ссылку на узел не принимает. */}
          <button
            ref={renameRef}
            type="button"
            onClick={() => {
              setColumn('Ревью');
              setScreen('rename');
            }}
          >
            Переименовать «Ревью»
          </button>
        </Modal>
        <Modal
          {...args}
          title={`Переименовать «${column ?? ''}»`}
          open={screen === 'rename'}
          replaced={screen === 'list'}
          initialFocus="first-field"
          returnFocus={renameRef}
          onClose={() => setScreen('list')}
          onExited={() => setColumn(null)}
          actions={
            <>
              <Button variant="secondary" onClick={() => setScreen('list')}>
                Отмена
              </Button>
              <Button variant="primary" onClick={() => setScreen('list')}>
                Сохранить
              </Button>
            </>
          }
        >
          <Input aria-label="Название" defaultValue={column ?? ''} />
        </Modal>
      </>
    );
  },
};
