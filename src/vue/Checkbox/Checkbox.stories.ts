import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Checkbox from './Checkbox.vue';
import type { CheckboxProps } from './model/types';

const meta = {
  title: 'UI/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  args: {
    label: 'Checkbox label',
  },
} satisfies Meta<CheckboxProps>;

export default meta;

type Story = StoryObj<typeof meta>;

const Row = {
  template: `
    <div style="display: flex; gap: 24px; align-items: center; flex-wrap: wrap">
      <slot />
    </div>
  `,
};

export const Default: Story = {};

export const Checked: Story = {
  args: { checked: true, label: 'Checked' },
};

export const Disabled: Story = {
  args: { disabled: true, label: 'disabled' },
};

export const CheckedDisabled: Story = {
  args: { checked: true, disabled: true, label: 'checked disabled' },
};

export const AllStates: Story = {
  render: () => ({
    components: { Checkbox, Row },
    template: `
      <Row>
        <Checkbox label="Checkbox label" />
        <Checkbox label="Checked" :checked="true" />
        <Checkbox label="disabled" disabled />
        <Checkbox label="checked disabled" :checked="true" disabled />
      </Row>
    `,
  }),
};
