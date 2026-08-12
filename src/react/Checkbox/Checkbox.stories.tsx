import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Checkbox } from './Checkbox';

const meta: Meta<typeof Checkbox> = {
  title: 'UI/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  args: {
    label: 'Checkbox label',
  },
};

export default meta;

type Story = StoryObj<typeof Checkbox>;

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Default: Story = {};

export const Checked: Story = {
  args: { defaultChecked: true, label: 'Checked' },
};

export const Disabled: Story = {
  args: { disabled: true, label: 'disabled' },
};

export const CheckedDisabled: Story = {
  args: { defaultChecked: true, disabled: true, label: 'checked disabled' },
};

export const AllStates: Story = {
  render: () => (
    <Row>
      <Checkbox label="Checkbox label" />
      <Checkbox label="Checked" defaultChecked />
      <Checkbox label="disabled" disabled />
      <Checkbox label="checked disabled" defaultChecked disabled />
    </Row>
  ),
};
