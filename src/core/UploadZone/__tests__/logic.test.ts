import { describe, expect, it } from 'vitest';
import { uploadZoneClassNames } from '../classNames';
import { hasDraggedFiles, resolveUploadZoneView } from '../logic';

describe('resolveUploadZoneView', () => {
  it('lights the zone up while files are over it and hides it where upload is off', () => {
    expect(resolveUploadZoneView({}).zoneClassName).toBe(uploadZoneClassNames.zone);
    expect(resolveUploadZoneView({ dragOver: true }).zoneClassName).toBe(
      `${uploadZoneClassNames.zone} ${uploadZoneClassNames.zoneOver}`,
    );
    expect(resolveUploadZoneView({ unavailable: true }).showZone).toBe(false);
  });
});

describe('hasDraggedFiles', () => {
  // Выделенный текст или ссылка, перетаскиваемые по странице, зону не будят.
  it('answers only to dragged files', () => {
    expect(hasDraggedFiles(['Files'])).toBe(true);
    expect(hasDraggedFiles(['text/plain', 'text/uri-list'])).toBe(false);
    expect(hasDraggedFiles(undefined)).toBe(false);
  });
});
