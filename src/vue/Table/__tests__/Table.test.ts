import userEvent from '@testing-library/user-event';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { tableClassNames } from '../../../core';
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '../index';

describe('Table (vue)', () => {
  it('exposes table / row / columnheader / cell roles', () => {
    const wrapper = mount({
      components: { Table, TableHeader, TableBody, TableRow, TableHead, TableCell },
      template: `
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Alice</TableCell>
              <TableCell>
                <button type="button">Edit</button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      `,
    });

    expect(wrapper.get('table').element.getAttribute('role')).toBeNull();
    expect(wrapper.get('table').element.tagName).toBe('TABLE');
    expect(wrapper.findAll('tr')).toHaveLength(2);
    expect(wrapper.findAll('th').map((node) => node.text())).toEqual(['Name', 'Role']);
    expect(wrapper.get('td button').text()).toBe('Edit');
  });

  it('renders default empty title, description and DocumentIcon outside the table', () => {
    const wrapper = mount({
      components: { Table, TableHeader, TableRow, TableHead, TableEmpty },
      template: `
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableEmpty />
        </Table>
      `,
    });

    const empty = wrapper.get(`.${tableClassNames.empty}`);
    expect(empty.get(`.${tableClassNames.emptyTitle}`).text()).toBe('No data');
    expect(empty.get(`.${tableClassNames.emptyDescription}`).text()).toBe(
      'Data will appear here when records are added',
    );
    expect(empty.find(`.${tableClassNames.emptyIcon} svg`).exists()).toBe(true);
    expect(wrapper.find('table').find(`.${tableClassNames.empty}`).exists()).toBe(false);
    expect(
      wrapper.element.querySelector(`.${tableClassNames.scroll} + .${tableClassNames.empty}`),
    ).not.toBeNull();
  });

  it('prefers empty slots over title / description props', () => {
    const wrapper = mount({
      components: { Table, TableEmpty },
      template: `
        <Table>
          <TableEmpty title="Prop title" description="Prop description">
            <template #icon><span data-testid="empty-icon">icon</span></template>
            <template #title>Slot title</template>
            <template #description>Slot description</template>
          </TableEmpty>
        </Table>
      `,
    });

    expect(wrapper.get('[data-testid="empty-icon"]').text()).toBe('icon');
    expect(wrapper.get(`.${tableClassNames.emptyTitle}`).text()).toBe('Slot title');
    expect(wrapper.get(`.${tableClassNames.emptyDescription}`).text()).toBe('Slot description');
  });

  it('merges consumer className onto the root and marks interactive rows', () => {
    const wrapper = mount({
      components: { Table, TableBody, TableRow, TableCell },
      template: `
        <Table class="org-table">
          <TableBody>
            <TableRow class="org-row" interactive>
              <TableCell class="org-cell">Alice</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      `,
    });

    expect(wrapper.get(`.${tableClassNames.root}`).classes()).toContain('org-table');
    expect(wrapper.get('tr').classes()).toContain(tableClassNames.rowInteractive);
    expect(wrapper.get('tr').classes()).toContain('org-row');
    expect(wrapper.get('td').classes()).toContain('org-cell');
  });
});

describe('TableHead sortable (vue, K-51)', () => {
  type Direction = 'asc' | 'desc' | null;

  /** Шапка с одним заголовком; порядок держит обёртка, как потребитель. */
  const mountHead = (props: Record<string, unknown>, label = 'Key') => {
    const sorts: Direction[] = [];
    const direction = ref<Direction>((props.sortDirection as Direction | undefined) ?? null);
    const Harness = defineComponent({
      setup: () => () =>
        h(Table, null, () =>
          h(TableHeader, null, () =>
            h(TableRow, null, () =>
              h(
                TableHead,
                {
                  ...props,
                  sortDirection: direction.value,
                  onSort: (next: Direction) => {
                    sorts.push(next);
                    direction.value = next;
                  },
                },
                () => label,
              ),
            ),
          ),
        ),
    });
    const wrapper = mount(Harness, { attachTo: document.body });
    return { wrapper, sorts };
  };

  it('stays plain text without a button or aria-sort when not sortable', () => {
    const wrapper = mount({
      components: { Table, TableHeader, TableRow, TableHead },
      template: `<Table><TableHeader><TableRow><TableHead>Assignee</TableHead></TableRow></TableHeader></Table>`,
    });

    expect(wrapper.get('th').attributes('aria-sort')).toBeUndefined();
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.get('th').text()).toBe('Assignee');
  });

  it('marks an inactive sortable column with aria-sort="none"', () => {
    const { wrapper } = mountHead({ sortable: true });

    expect(wrapper.get('th').attributes('aria-sort')).toBe('none');
    expect(wrapper.get('button').text()).toBe('Key');
    wrapper.unmount();
  });

  it('exposes the active direction in aria-sort and the button name', () => {
    const asc = mountHead(
      { sortable: true, sortDirection: 'asc', ascendingLabel: 'по возрастанию' },
      'Ключ',
    );
    expect(asc.wrapper.get('th').attributes('aria-sort')).toBe('ascending');
    expect(asc.wrapper.get('button').text()).toBe('Ключ, по возрастанию');
    expect(asc.wrapper.get('button').classes()).toContain(tableClassNames.sortActive);
    asc.wrapper.unmount();

    const desc = mountHead({ sortable: true, sortDirection: 'desc' });
    expect(desc.wrapper.get('th').attributes('aria-sort')).toBe('descending');
    expect(desc.wrapper.get('button').text()).toBe('Key, sorted descending');
    desc.wrapper.unmount();
  });

  it('emits the next direction on click: default → opposite → none', async () => {
    const { wrapper, sorts } = mountHead({ sortable: true, defaultSortDirection: 'desc' });

    await wrapper.get('button').trigger('click');
    await wrapper.get('button').trigger('click');
    await wrapper.get('button').trigger('click');

    expect(sorts).toEqual(['desc', 'asc', null]);
    expect(wrapper.get('th').attributes('aria-sort')).toBe('none');
    wrapper.unmount();
  });

  it('sorts from the keyboard with Enter and Space', async () => {
    const user = userEvent.setup();
    const { wrapper, sorts } = mountHead({ sortable: true });

    await user.tab();
    expect(document.activeElement).toBe(wrapper.get('button').element);

    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(sorts).toEqual(['asc', 'desc']);
    expect(wrapper.get('th').attributes('aria-sort')).toBe('descending');
    wrapper.unmount();
  });

  it('draws a decorative arrow of the default direction while inactive', () => {
    const { wrapper } = mountHead({ sortable: true, defaultSortDirection: 'desc' });

    const icon = wrapper.get(`.${tableClassNames.sortIcon}`);
    expect(icon.attributes('aria-hidden')).toBe('true');
    expect(icon.get('path').attributes('d')).toMatch(/^M12 5/);
    wrapper.unmount();
  });
});
