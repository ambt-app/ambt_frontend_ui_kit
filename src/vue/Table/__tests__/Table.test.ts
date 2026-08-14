import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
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
