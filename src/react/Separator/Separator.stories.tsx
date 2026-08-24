import { ArchiveIcon, EditIcon } from '@ambt-app/icons/react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Popup, PopupItem } from '../Popup';
import { Separator } from './Separator';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Separator> = {
  title: 'UI/Separator',
  component: Separator,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof Separator>;

/**
 * Соседи — настоящие Popup и PopupItem, а не заглушки на инлайновых стилях:
 * ширину и отступы разделитель берёт от родителя, и на выдуманной обёртке
 * сверять их было бы не с чем.
 */
export const InMenu: Story = {
  render: (args) => (
    <Popup>
      <PopupItem icon={<EditIcon aria-hidden />}>Переименовать</PopupItem>
      <Separator {...args} />
      <PopupItem tone="danger" icon={<ArchiveIcon aria-hidden />}>
        Архивировать
      </PopupItem>
    </Popup>
  ),
};
