import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Avatar } from '../Avatar';
import { PriorityIcon } from '../PriorityIcon';
import { GroupToggle } from './GroupToggle';
import type { GroupToggleProps } from './model/types';

const Interactive = (props: Omit<GroupToggleProps, 'expanded'> & { initial?: boolean }) => {
  const { initial = true, ...rest } = props;
  const [expanded, setExpanded] = useState(initial);
  return <GroupToggle {...rest} expanded={expanded} onExpandedChange={setExpanded} />;
};

const meta: Meta<typeof GroupToggle> = {
  title: 'UI/GroupToggle',
  component: GroupToggle,
  parameters: { layout: 'centered' },
  args: { expanded: true, label: 'В работе', count: '15', dot: 'progress' },
};

export default meta;

type Story = StoryObj<typeof GroupToggle>;

export const Default: Story = {};

/** NF-25 · основания группировки: статус (точка категории), исполнитель (аватар 22, «вы»), приоритет. */
export const Leading: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
      <Interactive label="К выполнению" count="26" dot="todo" />
      <Interactive label="Готово" count="11" dot="done" initial={false} />
      <Interactive
        label="К. Кузнецова"
        tag="вы"
        count="14"
        leading={<Avatar size={22}>КК</Avatar>}
      />
      <Interactive
        label="Без исполнителя"
        count="9"
        leading={
          <Avatar size={22} tone="secondary">
            ?
          </Avatar>
        }
      />
      <Interactive label="Высокий" count="9" leading={<PriorityIcon level="high" size={16} />} />
      <Interactive label="Без приоритета" count="1 204" />
    </div>
  ),
};

/** NF-25 · над карточками (< 768): во всю ширину, 44, --s2 в рамке. */
export const Card: Story = {
  render: () => (
    <div style={{ width: 343, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Interactive
        variant="card"
        label="К. Кузнецова"
        tag="вы"
        count="14"
        leading={<Avatar size={22}>КК</Avatar>}
      />
      <Interactive
        variant="card"
        label="Очень длинное имя колонки доски, которое не помещается"
        count="3"
        dot="todo"
        initial={false}
      />
    </div>
  ),
};
