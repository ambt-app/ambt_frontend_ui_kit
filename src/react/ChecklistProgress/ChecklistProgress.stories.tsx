import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { ChecklistProgress } from './ChecklistProgress';

const label = (done: number, total: number): string =>
  done === total ? `Чек-лист: отмечены все ${total}` : `Чек-лист: отмечено ${done} из ${total}`;

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof ChecklistProgress> = {
  title: 'UI/ChecklistProgress',
  component: ChecklistProgress,
  parameters: { layout: 'padded' },
  args: { done: 3, total: 5, label: label(3, 5) },
  argTypes: { variant: { control: 'inline-radio', options: ['badge', 'bar'] } },
};

export default meta;

type Story = StoryObj<typeof ChecklistProgress>;

/** K-56 · TW-10.27, TW-21.71: значок «3/5» на карточке доски и в «Задачах». */
export const Badge: Story = {};

/** K-56 · TW-14.81: строка «3 из 5» с полосой у подписи «Описание». */
export const Bar: Story = { args: { variant: 'bar', text: '3 из 5' } };

/** K-56: все сочетания — часть, все отмечены (тон «готово»), 1 из 4, пунктов нет. */
export const States: Story = {
  render: () => (
    <div
      style={{ display: 'grid', gridTemplateColumns: '160px auto', gap: 12, alignItems: 'center' }}
    >
      {(
        [
          ['строка · шторка', 3, 5, 'bar'],
          ['строка · все отмечены', 5, 5, 'bar'],
          ['значок', 3, 5, 'badge'],
          ['значок · все отмечены', 5, 5, 'badge'],
          ['значок · 1 из 4', 1, 4, 'badge'],
          ['пунктов нет', 0, 0, 'badge'],
        ] as const
      ).map(([name, done, total, variant]) => (
        <div key={name} style={{ display: 'contents' }}>
          <span style={{ fontFamily: 'var(--fm)', fontSize: 11, color: 'var(--sub)' }}>{name}</span>
          <span>
            <ChecklistProgress
              variant={variant}
              done={done}
              total={total}
              label={label(done, total)}
              text={`${done} из ${total}`}
            />
          </span>
        </div>
      ))}
    </div>
  ),
};
