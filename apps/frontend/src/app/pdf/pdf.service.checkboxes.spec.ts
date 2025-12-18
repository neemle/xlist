import { TestBed } from '@angular/core/testing';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { PdfService } from './pdf.service';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readStringField(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string') {
    throw new Error(`Expected string field: ${field}`);
  }
  return value;
}

function readColumns(value: Record<string, unknown>): unknown[] {
  const columns = value['columns'];
  if (!Array.isArray(columns)) {
    throw new Error('Expected columns array');
  }
  return columns;
}

function readCanvas(value: Record<string, unknown>): unknown[] {
  const canvas = value['canvas'];
  if (!Array.isArray(canvas)) {
    throw new Error('Expected canvas array');
  }
  return canvas;
}

describe(`${PdfService.name} (checkbox rendering)`, () => {
  let service: PdfService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PdfService],
    });
    service = TestBed.inject(PdfService);
  });

  it('renders checkboxes using canvas shapes (font-independent)', () => {
    const list: ApiList = { id: 'l', title: 'Groceries', isTemplate: false, createdAt: '', updatedAt: '' };
    const items: ApiListItem[] = [
      { id: 'i1', listId: 'l', text: 'Milk', isChecked: true, createdAt: '', updatedAt: '' },
      { id: 'i2', listId: 'l', text: 'Bread', isChecked: false, createdAt: '', updatedAt: '' },
    ];

    const doc = service.buildDocumentDefinition(list, items, '2025-01-01');
    const content: unknown = doc.content;
    expect(Array.isArray(content)).toBe(true);
    if (!Array.isArray(content)) {
      throw new Error('Expected content array');
    }

    const itemLines = content.filter((value): value is Record<string, unknown> => isRecord(value) && Array.isArray(value['columns']));
    expect(itemLines.length).toBe(items.length);

    itemLines.forEach((line, index) => {
      const columns = readColumns(line);
      expect(columns.length).toBe(2);
      const checkboxColumn = columns[0];
      const textColumn = columns[1];

      if (!isRecord(checkboxColumn)) {
        throw new Error('Expected checkbox column object');
      }
      if (!isRecord(textColumn)) {
        throw new Error('Expected text column object');
      }

      expect(readStringField(textColumn, 'text')).toBe(items[index]?.text ?? '');

      const canvasElements = readCanvas(checkboxColumn).filter(isRecord);
      const types = canvasElements.map((el) => readStringField(el, 'type'));
      expect(types.includes('rect')).toBe(true);

      const shouldBeChecked = items[index]?.isChecked === true;
      expect(types.includes('polyline')).toBe(shouldBeChecked);
    });
  });
});
