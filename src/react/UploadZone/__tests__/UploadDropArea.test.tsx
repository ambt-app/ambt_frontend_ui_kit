import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UploadDropArea } from '../UploadDropArea';

const file = new File(['zip'], 'логи-стенда-05-10.zip', { type: 'application/zip' });
const transfer = (files: File[] = [file]) => ({ types: ['Files'], files, dropEffect: 'copy' });

const renderArea = (props: Partial<Parameters<typeof UploadDropArea>[0]> = {}) =>
  render(
    <UploadDropArea
      text="Отпустите, чтобы прикрепить к задаче"
      label="Прикрепить файлы к задаче DEV-14"
      onFiles={() => undefined}
      data-testid="area"
      {...props}
    >
      <p>Описание</p>
      <textarea aria-label="Комментарий" />
    </UploadDropArea>,
  );

const region = () => screen.queryByRole('region', { name: 'Прикрепить файлы к задаче DEV-14' });

describe('UploadDropArea (NF-30.7)', () => {
  it('shows the frame while files are dragged over and takes the drop', () => {
    const onFiles = vi.fn();
    renderArea({ onFiles });
    const area = screen.getByTestId('area');
    const inner = screen.getByText('Описание');
    fireEvent.dragEnter(area, { dataTransfer: transfer() });
    fireEvent.dragEnter(inner, { dataTransfer: transfer() });
    fireEvent.dragLeave(area, { dataTransfer: transfer() });
    // Ушли с обёртки на дочерний элемент — рамка остаётся.
    expect(region()).toHaveTextContent('Отпустите, чтобы прикрепить к задаче');
    fireEvent.drop(inner, { dataTransfer: transfer() });
    expect(onFiles).toHaveBeenCalledWith([file]);
    expect(region()).toBeNull();
  });

  it('hides the frame when the drag leaves', () => {
    renderArea();
    const area = screen.getByTestId('area');
    fireEvent.dragEnter(area, { dataTransfer: transfer() });
    fireEvent.dragLeave(area, { dataTransfer: transfer() });
    expect(region()).toBeNull();
  });

  it('ignores text being dragged', () => {
    renderArea();
    fireEvent.dragEnter(screen.getByTestId('area'), {
      dataTransfer: { types: ['text/plain'], files: [] },
    });
    expect(region()).toBeNull();
  });

  it('leaves a drop the inner field took', () => {
    const onFiles = vi.fn();
    renderArea({ onFiles });
    const field = screen.getByRole('textbox', { name: 'Комментарий' });
    field.addEventListener('drop', (event) => event.preventDefault());
    fireEvent.drop(field, { dataTransfer: transfer() });
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('swallows the drop without the frame when disabled', () => {
    const onFiles = vi.fn();
    renderArea({ onFiles, disabled: true });
    const area = screen.getByTestId('area');
    fireEvent.dragEnter(area, { dataTransfer: transfer() });
    expect(region()).toBeNull();
    const dropped = fireEvent.drop(area, { dataTransfer: transfer() });
    expect(dropped).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();
  });
});
