import { TestBed } from '@angular/core/testing';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { PdfService } from './pdf.service';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readText(value: unknown): string {
  if (!isRecord(value)) {
    throw new Error('Expected text object');
  }
  const text = value['text'];
  if (typeof text !== 'string') {
    throw new Error('Expected text string');
  }
  return text;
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
      { id: 'i1', listId: 'l', text: 'Milk', count: 2, isChecked: true, createdAt: '', updatedAt: '' },
      { id: 'i2', listId: 'l', text: 'Bread', count: 1, isChecked: false, createdAt: '', updatedAt: '' },
    ];

    const doc = service.buildDocumentDefinition(list, items, '2025-01-01');
    expect(doc.pageSize).toBe('A4');
    expect(doc.pageOrientation).toBe('portrait');

    const content: unknown = doc.content;
    expect(Array.isArray(content)).toBe(true);
    if (Array.isArray(content)) {
      const textValues = content
        .map((c): string | undefined => (isRecord(c) && typeof c['text'] === 'string' ? c['text'] : undefined))
        .filter((t): t is string => typeof t === 'string');
      expect(textValues.some((t) => t === 'Groceries')).toBe(true);

      const table = content.find((c): c is Record<string, unknown> => isRecord(c) && isRecord(c['table']));
      expect(isRecord(table)).toBe(true);
      if (!isRecord(table) || !isRecord(table['table'])) {
        throw new Error('Expected table');
      }
      const bodyValue = table['table']['body'];
      expect(Array.isArray(bodyValue)).toBe(true);
      if (!Array.isArray(bodyValue)) {
        throw new Error('Expected table body');
      }
      expect(bodyValue.length).toBe(items.length + 1);

      const headerRow = bodyValue[0];
      if (!Array.isArray(headerRow)) {
        throw new Error('Expected header row');
      }
      expect(headerRow.length).toBe(4);
      expect(readText(headerRow[1])).toBe('Item');
      expect(readText(headerRow[2])).toBe('Count needed');
      expect(readText(headerRow[3])).toBe('Count done');

      const milkRow = bodyValue[1];
      if (!Array.isArray(milkRow)) {
        throw new Error('Expected item row');
      }
      expect(milkRow.length).toBe(4);
      expect(readText(milkRow[1])).toBe('Milk');
      expect(readText(milkRow[2])).toBe('2');
      expect(readText(milkRow[3])).toBe('');
    }
  });
});
