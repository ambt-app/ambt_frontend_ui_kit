import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Switch } from './Switch';

const meta: Meta<typeof Switch> = {
  title: 'UI/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Switch label',
  },
};

export default meta;

type Story = StoryObj<typeof Switch>;

const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div>
);

export const Default: Story = {};

export const Checked: Story = {
  args: { defaultChecked: true, children: 'Checked' },
};

export const Disabled: Story = {
  args: { disabled: true, children: 'disabled' },
};

export const CheckedDisabled: Story = {
  args: { defaultChecked: true, disabled: true, children: 'checked disabled' },
};

export const AllStates: Story = {
  render: () => (
    <Row>
      <Switch>Switch label</Switch>
      <Switch defaultChecked>Checked</Switch>
      <Switch disabled>disabled</Switch>
      <Switch defaultChecked disabled>
        checked disabled
      </Switch>
    </Row>
  ),
};
