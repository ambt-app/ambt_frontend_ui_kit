import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { uploadZoneClassNames } from '../../../core';
import { UploadZone } from '../UploadZone';

const files = [
  new File(['%PDF'], 'svc-tracker-архитектура.pdf', { type: 'application/pdf' }),
  new File(['zip'], 'логи-стенда-07-10.zip', { type: 'application/zip' }),
];

const zone = (): HTMLElement =>
  screen.getByRole('button', { name: 'Перетащите файлы сюда или выберите' });

const renderZone = (props: Partial<Parameters<typeof UploadZone>[0]> = {}) =>
  render(
    <UploadZone
      text="Перетащите файлы сюда или"
      actionText="выберите"
      unavailableText="Добавить файл можно с компьютера"
      onFiles={() => undefined}
      {...props}
    />,
  );

describe('UploadZone (react)', () => {
  it('takes the files chosen in the dialog', async () => {
    const user = userEvent.setup();
    const onFiles = vi.fn();
    const { container } = renderZone({ onFiles });
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('no file input');
    }
    const open = vi.spyOn(input, 'click');

    await user.click(zone());
    expect(open).toHaveBeenCalledTimes(1);

    await user.upload(input, files);
    expect(onFiles).toHaveBeenCalledWith(files);
  });

  // WK-10.8: над зоной — рамка --accT; текст внутри зоны подсветку не гасит.
  it('lights up while files are dragged over it and takes the dropped ones', () => {
    const onFiles = vi.fn();
    renderZone({ onFiles });
    const dataTransfer = { types: ['Files'], files };

    fireEvent.dragEnter(zone(), { dataTransfer });
    fireEvent.dragEnter(zone(), { dataTransfer });
    fireEvent.dragLeave(zone(), { dataTransfer });
    expect(zone()).toHaveClass(uploadZoneClassNames.zoneOver);

    fireEvent.drop(zone(), { dataTransfer });
    expect(zone()).not.toHaveClass(uploadZoneClassNames.zoneOver);
    expect(onFiles).toHaveBeenCalledWith(files);
  });

  // Выключенная зона не берёт файлы, но бросок гасит: иначе браузер откроет
  // файл в этой вкладке и унесёт несохранённую правку (ревью #105).
  it('holds a drop on a disabled zone without taking the files', async () => {
    const user = userEvent.setup();
    const onFiles = vi.fn();
    const { container } = renderZone({ onFiles, disabled: true });
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    const open = input ? vi.spyOn(input, 'click') : null;
    const dataTransfer = { types: ['Files'], files, dropEffect: 'copy' };

    expect(zone()).toHaveAttribute('aria-disabled', 'true');
    expect(zone()).not.toBeDisabled();
    expect(fireEvent.dragOver(zone(), { dataTransfer })).toBe(false);
    expect(dataTransfer.dropEffect).toBe('none');
    expect(zone()).not.toHaveClass(uploadZoneClassNames.zoneOver);
    expect(fireEvent.drop(zone(), { dataTransfer })).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();

    await user.click(zone());
    expect(open).not.toHaveBeenCalled();
  });

  it('ignores dragged text', () => {
    renderZone();

    fireEvent.dragEnter(zone(), { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(zone()).not.toHaveClass(uploadZoneClassNames.zoneOver);
  });

  // WK-12.10: на 375 загрузки нет — строка с замком.
  it('shows the hint instead of the zone where upload is off', () => {
    renderZone({ unavailable: true });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Добавить файл можно с компьютера')).toBeInTheDocument();
  });
});
