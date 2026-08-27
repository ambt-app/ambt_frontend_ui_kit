import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import type { RadioProps } from './model/types';
import Radio from './Radio.vue';

const meta = {
  title: 'UI/Radio',
  component: Radio,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<RadioProps>;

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
    components: { Radio },
    template: '<Radio>Radio label</Radio>',
  }),
};

export const Checked: Story = {
  render: () => ({
    components: { Radio },
    template: '<Radio :model-value="true">Checked</Radio>',
  }),
};

export const Disabled: Story = {
  render: () => ({
    components: { Radio },
    template: '<Radio disabled>disabled</Radio>',
  }),
};

export const CheckedDisabled: Story = {
  render: () => ({
    components: { Radio },
    template: '<Radio :model-value="true" disabled>checked disabled</Radio>',
  }),
};

export const AllStates: Story = {
  render: () => ({
    components: { Radio, Row },
    template: `
      <Row>
        <Radio>Radio label</Radio>
        <Radio :model-value="true">Checked</Radio>
        <Radio disabled>disabled</Radio>
        <Radio :model-value="true" disabled>checked disabled</Radio>
      </Row>
    `,
  }),
};

// В группе каждое радио controlled: uncontrolled-соседи не узнали бы,
// что браузер снял их выбор при клике по другому пункту.
export const Group: Story = {
  render: () => ({
    components: { Radio },
    setup() {
      const mode = ref('light');
      const options = [
        { value: 'light', label: 'Светлая' },
        { value: 'dark', label: 'Тёмная' },
        { value: 'system', label: 'Системная' },
      ];
      return { mode, options };
    },
    template: `
      <div style="display: flex; flex-direction: column; gap: 12px">
        <Radio
          v-for="option in options"
          :key="option.value"
          name="appearance-mode"
          :value="option.value"
          :model-value="mode === option.value"
          @update:model-value="mode = option.value"
        >{{ option.label }}</Radio>
      </div>
    `,
  }),
};
