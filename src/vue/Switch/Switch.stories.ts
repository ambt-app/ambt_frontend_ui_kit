import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import type { SwitchProps } from './model/types';
import Switch from './Switch.vue';

const meta = {
  title: 'UI/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<SwitchProps>;

export default meta;

type Story = StoryObj<typeof meta>;

const Row = {
  template: `
    <div style="display: flex; gap: 24px; align-items: center; flex-wrap: wrap">
      <slot />
    </div>
  `,
};

export const Default: Story = {
  render: () => ({
    components: { Switch },
    template: '<Switch>Switch label</Switch>',
  }),
};

export const Checked: Story = {
  render: () => ({
    components: { Switch },
    template: '<Switch :model-value="true">Checked</Switch>',
  }),
};

export const Disabled: Story = {
  render: () => ({
    components: { Switch },
    template: '<Switch disabled>disabled</Switch>',
  }),
};

export const CheckedDisabled: Story = {
  render: () => ({
    components: { Switch },
    template: '<Switch :model-value="true" disabled>checked disabled</Switch>',
  }),
};

export const AllStates: Story = {
  render: () => ({
    components: { Switch, Row },
    template: `
      <Row>
        <Switch>Switch label</Switch>
        <Switch :model-value="true">Checked</Switch>
        <Switch disabled>disabled</Switch>
        <Switch :model-value="true" disabled>checked disabled</Switch>
      </Row>
    `,
  }),
};
