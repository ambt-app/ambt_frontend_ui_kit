import { type ReactNode, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Radio } from './Radio';

const meta: Meta<typeof Radio> = {
  title: 'UI/Radio',
  component: Radio,
  parameters: {
    layout: 'centered',
  },
  args: {
    checked: false,
    children: 'Radio label',
  },
};

export default meta;

type Story = StoryObj<typeof Radio>;

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Default: Story = {};

export const Checked: Story = {
  args: { checked: true, children: 'Checked' },
};

export const Disabled: Story = {
  args: { disabled: true, children: 'disabled' },
};

export const CheckedDisabled: Story = {
  args: { checked: true, disabled: true, children: 'checked disabled' },
};

export const AllStates: Story = {
  render: () => (
    <Row>
      <Radio checked={false}>Radio label</Radio>
      <Radio checked>Checked</Radio>
      <Radio checked={false} disabled>
        disabled
      </Radio>
      <Radio checked disabled>
        checked disabled
      </Radio>
    </Row>
  ),
};

// В группе каждое радио controlled: uncontrolled-соседи не узнали бы,
// что браузер снял их выбор при клике по другому пункту.
const GroupDemo = () => {
  const [value, setValue] = useState('light');
  const options = [
    { value: 'light', label: 'Светлая' },
    { value: 'dark', label: 'Тёмная' },
    { value: 'system', label: 'Системная' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {options.map((option) => (
        <Radio
          key={option.value}
          name="appearance-mode"
          value={option.value}
          checked={value === option.value}
          onCheckedChange={() => setValue(option.value)}
        >
          {option.label}
        </Radio>
      ))}
    </div>
  );
};

export const Group: Story = {
  render: () => <GroupDemo />,
};
