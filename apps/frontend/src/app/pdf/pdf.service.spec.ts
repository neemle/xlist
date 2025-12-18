import { TestBed } from '@angular/core/testing';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { PdfService } from './pdf.service';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

describe(PdfService.name, () => {
  let service: PdfService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PdfService],
    });
    service = TestBed.inject(PdfService);
  });

  it('buildFileName sanitizes title', () => {
    const filename = service.buildFileName('My / List', '2025-01-01');
    expect(filename).toBe('My - List-2025-01-01.pdf');
  });

  it('buildDocumentDefinition contains title and checkbox lines', () => {
    const list: ApiList = { id: 'l', title: 'Groceries', isTemplate: false, createdAt: '', updatedAt: '' };
    const items: ApiListItem[] = [
      { id: 'i1', listId: 'l', text: 'Milk', isChecked: true, createdAt: '', updatedAt: '' },
      { id: 'i2', listId: 'l', text: 'Bread', isChecked: false, createdAt: '', updatedAt: '' },
    ];

    const doc = service.buildDocumentDefinition(list, items, '2025-01-01');
    expect(doc.pageSize).toBe('A4');
    expect(doc.pageOrientation).toBe('portrait');

    const content: unknown = doc.content;
    expect(Array.isArray(content)).toBe(true);
    if (Array.isArray(content)) {
      const textValues = content
        .map((c): string | undefined => {
          if (typeof c === 'string') {
            return c;
          }
          if (isRecord(c) && typeof c['text'] === 'string') {
            return c['text'];
          }
          return undefined;
        })
        .filter((t): t is string => typeof t === 'string');
      expect(textValues.some((t) => t === 'Groceries')).toBe(true);
      expect(textValues.some((t) => typeof t === 'string' && t.includes('☑'))).toBe(true);
      expect(textValues.some((t) => typeof t === 'string' && t.includes('☐'))).toBe(true);
    }
  });
});
