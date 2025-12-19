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
      { id: 'i1', listId: 'l', text: 'Milk', count: 2, isChecked: true, createdAt: '', updatedAt: '' },
      { id: 'i2', listId: 'l', text: 'Bread', count: 1, isChecked: false, createdAt: '', updatedAt: '' },
    ];

    const doc = service.buildDocumentDefinition(list, items, '2025-01-01');
    const content: unknown = doc.content;
    expect(Array.isArray(content)).toBe(true);
    if (!Array.isArray(content)) {
      throw new Error('Expected content array');
    }

    const table = content.find((value): value is Record<string, unknown> => isRecord(value) && isRecord(value['table']));
    if (!table || !isRecord(table['table'])) {
      throw new Error('Expected table');
    }
    const bodyValue = table['table']['body'];
    if (!Array.isArray(bodyValue)) {
      throw new Error('Expected table body array');
    }

    const itemRows = bodyValue.slice(1);
    expect(itemRows.length).toBe(items.length);

    itemRows.forEach((row, index) => {
      if (!Array.isArray(row)) {
        throw new Error('Expected table row array');
      }
      expect(row.length).toBe(4);

      const checkboxCell = row[0];
      const textCell = row[1];
      const countCell = row[2];
      const doneCell = row[3];

      if (!isRecord(checkboxCell)) {
        throw new Error('Expected checkbox cell object');
      }
      if (!isRecord(textCell)) {
        throw new Error('Expected text cell object');
      }
      if (!isRecord(countCell)) {
        throw new Error('Expected count cell object');
      }
      if (!isRecord(doneCell)) {
        throw new Error('Expected done cell object');
      }

      const expectedItem = items[index];
      expect(readStringField(textCell, 'text')).toBe(expectedItem?.text ?? '');
      expect(readStringField(countCell, 'text')).toBe(String(expectedItem?.count ?? 0));
      expect(readStringField(doneCell, 'text')).toBe('');

      const canvasElements = readCanvas(checkboxCell).filter(isRecord);
      const types = canvasElements.map((el) => readStringField(el, 'type'));
      expect(types.includes('rect')).toBe(true);

      const shouldBeChecked = expectedItem?.isChecked === true;
      expect(types.includes('polyline')).toBe(shouldBeChecked);
    });
  });
});
