import { MoreIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Card } from './Card';
import { CardActions } from './CardActions';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  args: {
    title: 'Title',
    titleAs: 'p',
  },
  argTypes: {
    titleAs: {
      control: 'select',
      options: ['p', 'div', 'h2', 'h3', 'h4'],
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 400 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    title: 'Title',
    children: <p style={{ margin: 0, color: 'var(--sub)' }}>Card body content</p>,
  },
};

export const TitleOnly: Story = {
  args: {
    title: 'Title',
  },
};

export const ContentOnly: Story = {
  args: {
    title: undefined,
    children: <p style={{ margin: 0, color: 'var(--sub)' }}>Card body without a title</p>,
  },
};

export const WithActions: Story = {
  args: {
    title: 'Личные данные',
    actions: (
      <Button variant="ghost" size="small">
        Редактировать
      </Button>
    ),
    children: <p style={{ margin: 0, color: 'var(--sub)' }}>Card body content</p>,
  },
};

export const TitleAsDiv: Story = {
  args: {
    title: (
      <>
        <span>Title</span>
        <span style={{ marginLeft: 8, color: 'var(--sub)' }}>badge</span>
      </>
    ),
    titleAs: 'div',
    children: <p style={{ margin: 0, color: 'var(--sub)' }}>Card body content</p>,
  },
};

/**
 * Отклик на наведение и на фокус ссылки внутри. Кликабельность даёт не проп, а
 * потребитель — здесь это ссылка, растянутая по карточке псевдоэлементом, как
 * на карточке доски трекера.
 *
 * Сам отклик у каждой стилистики свой и приходит переменными --ch*: Верстак
 * обводит карточку пунктиром, не двигая её; Бетон прыгает по диагонали с
 * жёсткой тенью ступенями; Иней приподнимает и усиливает стекло; Линза
 * подрастает с перелётом. Переключается тулбаром стилистики, без правки стори.
 */
export const Interactive: Story = {
  args: {
    title: undefined,
    interactive: true,
    children: (
      <a
        href="#board"
        style={{
          color: 'inherit',
          textDecoration: 'none',
          font: 'inherit',
        }}
      >
        Разработка
      </a>
    ),
  },
};

/**
 * Вторая плотность языка: поля 12/13 вместо 18/18/16. Просторная карточка
 * стоит под содержимое страницы, плотная — под элемент списка: карточку задачи
 * на канбане, плитку в ряду. Всё остальное — поверхность, рамка, радиус, тень,
 * стекло и отклик — у них общее, поэтому это ось, а не второй компонент.
 */
export const Compact: Story = {
  args: {
    title: undefined,
    compact: true,
    interactive: true,
    children: (
      <>
        <div style={{ marginBottom: 7, color: 'var(--accT)', fontFamily: 'var(--fm)' }}>DEV-14</div>
        <div style={{ fontSize: 13.5, fontWeight: 500 }}>Починить импорт CSV с BOM</div>
      </>
    ),
  },
};

/**
 * Действия по наведению — «⋯» карточки задачи и карточки доски в прототипе
 * (:482, :487, :159, :167). Мышью кнопка прозрачна, пока указатель не над
 * карточкой; Tab до неё проявляет её фокусом; на таче она видна всегда.
 * `actionsActive` — меню открыто: кнопка держится видимой, когда указатель
 * ушёл с карточки.
 *
 * «⋯» стоит не в шапке, а в строке ключа, — поэтому `CardActions`, а не слот
 * `actions`: у плотной карточки шапки в прототипе нет. Слот шапки ось прячет
 * так же — включите `actionsOnHover` у «WithActions».
 *
 * Заголовок — ссылка, растянутая по карточке, как у карточек задачи и доски
 * трекера. «⋯» обязана попадать поверх неё и в покое, и пока проявляется:
 * быстрый клик по ней открывает меню, а не задачу.
 */
export const ActionsOnHover: Story = {
  argTypes: {
    actionsOnHover: { control: 'boolean' },
    actionsActive: { control: 'boolean' },
  },
  args: {
    title: undefined,
    compact: true,
    interactive: true,
    actionsOnHover: true,
    actionsActive: false,
    // Опора растянутой ссылки — забота потребителя, не карточки.
    style: { position: 'relative' },
    children: (
      <>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 7,
          }}
        >
          <span style={{ color: 'var(--accT)', fontFamily: 'var(--fm)' }}>DEV-14</span>
          <CardActions>
            <Button
              variant="ghost"
              size="small"
              iconOnly
              icon={<MoreIcon />}
              aria-label="Действия с задачей"
              // Над ссылкой кнопку поднимает потребитель, как «⋯» трекера: на
              // таче прозрачности нет, и слоя оси тоже.
              style={{ zIndex: 1 }}
            />
          </CardActions>
        </div>
        <a
          href="#task"
          style={{
            display: 'block',
            color: 'inherit',
            textDecoration: 'none',
            fontSize: 13.5,
            fontWeight: 500,
          }}
        >
          Починить импорт CSV с BOM
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0 }} />
        </a>
      </>
    ),
  },
};
