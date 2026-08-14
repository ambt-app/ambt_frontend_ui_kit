<script setup lang="ts">
import {
  Comment,
  computed,
  Fragment,
  normalizeClass,
  Text,
  useAttrs,
  useSlots,
  type VNode,
  type VNodeArrayChildren,
} from 'vue';
import { resolveTableView } from '../../core';
import TableEmpty from './TableEmpty.vue';

defineOptions({ inheritAttrs: false });

const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTableView({
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
  };
});

/** Разворачивает Fragment и отбрасывает комментарии/пробелы. */
const flattenSlotNodes = (nodes: VNodeArrayChildren): VNode[] => {
  const result: VNode[] = [];
  for (const node of nodes) {
    if (node == null || typeof node === 'boolean') {
      continue;
    }
    if (typeof node === 'string' || typeof node === 'number') {
      continue;
    }
    if (Array.isArray(node)) {
      result.push(...flattenSlotNodes(node));
      continue;
    }
    const vnode = node as VNode;
    if (vnode.type === Comment || vnode.type === Text) {
      continue;
    }
    if (vnode.type === Fragment) {
      const children = vnode.children;
      if (Array.isArray(children)) {
        result.push(...flattenSlotNodes(children as VNodeArrayChildren));
      }
      continue;
    }
    result.push(vnode);
  }
  return result;
};

/** TableEmpty — сосед `<table>`, не потомок; сравниваем type с импортом SFC. */
const isTableEmptyVNode = (vnode: VNode): boolean => {
  if (vnode.type === TableEmpty) {
    return true;
  }
  // HMR / обёртки: имя SFC совпадает с файлом.
  if (typeof vnode.type === 'object' && vnode.type !== null && '__name' in vnode.type) {
    return (vnode.type as { __name?: string }).__name === 'TableEmpty';
  }
  return false;
};

const partitionedChildren = computed(() => {
  const raw = slots.default?.() ?? [];
  const flat = flattenSlotNodes(raw);
  const tableChildren: VNode[] = [];
  const emptyChildren: VNode[] = [];
  for (const child of flat) {
    if (isTableEmptyVNode(child)) {
      emptyChildren.push(child);
    } else {
      tableChildren.push(child);
    }
  }
  return { tableChildren, emptyChildren };
});

/** Функциональный «компонент» — рендер уже собранных VNode внутри `<table>`. */
const renderTableChildren = () => partitionedChildren.value.tableChildren;

/** Empty-панель снаружи `<table>`, под scroll-обёрткой. */
const renderEmptyChildren = () => partitionedChildren.value.emptyChildren;
</script>

<template>
  <div v-bind="rootAttrs">
    <div :class="view.scrollClassName">
      <table :class="view.tableClassName">
        <component :is="renderTableChildren" />
      </table>
    </div>
    <component :is="renderEmptyChildren" />
  </div>
</template>
