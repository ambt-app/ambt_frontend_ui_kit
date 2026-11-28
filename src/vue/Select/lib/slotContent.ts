import { Comment, Fragment, Text, type VNodeArrayChildren } from 'vue';

/**
 * Есть ли в отрисованном слоте что показать. `<TypeIcon v-if="option.type" />`
 * у пункта без типа («Без эпика») даёт узел-комментарий, и пустой слот 16 с
 * зазором 6 сдвинул бы подпись этого пункта правее соседей — в кадре K-17 она
 * стоит у точки. То же у значка выбранного в поле (`#value-icon`): пустой слот
 * 16 с зазором 8 сдвинул бы подпись.
 */
export const isRenderable = (nodes: VNodeArrayChildren): boolean =>
  nodes.some((node) => {
    if (node == null || typeof node === 'boolean') {
      return false;
    }
    if (typeof node === 'string' || typeof node === 'number') {
      return String(node).trim() !== '';
    }
    if (Array.isArray(node)) {
      return isRenderable(node);
    }
    if (node.type === Comment) {
      return false;
    }
    if (node.type === Text) {
      return String(node.children ?? '').trim() !== '';
    }
    if (node.type === Fragment && Array.isArray(node.children)) {
      return isRenderable(node.children as VNodeArrayChildren);
    }
    return true;
  });
