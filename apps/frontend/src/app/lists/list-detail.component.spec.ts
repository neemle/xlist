import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { API_BASE_URL } from '../core/api/api-base-url.token';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { PdfService } from '../pdf/pdf.service';
import { ListDetailComponent } from './list-detail.component';

describe(ListDetailComponent.name, () => {
  let httpMock: HttpTestingController;
  let pdfCalls: Array<{ list: ApiList; items: ApiListItem[] }>;

  beforeEach(async () => {
    pdfCalls = [];
    await TestBed.configureTestingModule({
      imports: [ListDetailComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://api.test' },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        { provide: MatSnackBar, useValue: { open: () => undefined } },
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(undefined) }) } },
        {
          provide: PdfService,
          useValue: {
            downloadList: (list: ApiList, items: ApiListItem[]) => {
              pdfCalls.push({ list, items });
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adds a new item on form submit', () => {
    const fixture = TestBed.createComponent(ListDetailComponent);
    fixture.componentInstance.list.set({ id: 'list-1', title: 'My List', isTemplate: false, createdAt: '', updatedAt: '' });
    fixture.detectChanges();

    fixture.componentInstance.newItemControl.setValue('Milk');
    fixture.componentInstance.newItemCountControl.setValue(2);
    fixture.detectChanges();

    const root: unknown = fixture.nativeElement;
    expect(root instanceof HTMLElement).toBe(true);
    if (!(root instanceof HTMLElement)) {
      throw new Error('Expected root HTMLElement');
    }

    const form: Element | null = root.querySelector('form.new-item');
    expect(form instanceof HTMLFormElement).toBe(true);
    if (!(form instanceof HTMLFormElement)) {
      throw new Error('Expected HTMLFormElement');
    }

    const submitEvent = new Event('submit', { cancelable: true });
    form.dispatchEvent(submitEvent);
    expect(submitEvent.defaultPrevented).toBe(true);

    const createReq = httpMock.expectOne((req) => req.method === 'POST' && req.url === 'http://api.test/lists/list-1/items');
    expect(createReq.request.body).toEqual({ text: 'Milk', count: 2 });
    createReq.flush({ id: 'i1', listId: 'list-1', text: 'Milk', count: 2, isChecked: false, createdAt: '', updatedAt: '' });

    const refreshedReq = httpMock.expectOne((req) => req.method === 'GET' && req.url === 'http://api.test/lists/list-1/items');
    const items: ApiListItem[] = [
      { id: 'i1', listId: 'list-1', text: 'Milk', count: 2, isChecked: false, createdAt: '', updatedAt: '' },
    ];
    refreshedReq.flush(items);
    fixture.detectChanges();

    expect(fixture.componentInstance.newItemControl.value).toBe('');
    expect(fixture.componentInstance.newItemCountControl.value).toBe(1);
    const itemText: Element | null = root.querySelector('.item-text');
    expect(itemText instanceof HTMLElement).toBe(true);
    if (itemText instanceof HTMLElement) {
      expect(itemText.textContent?.trim()).toBe('Milk');
    }
  });

  it('right-aligns the count field in list view mode', () => {
    const fixture = TestBed.createComponent(ListDetailComponent);
    fixture.componentInstance.list.set({ id: 'list-1', title: 'My List', isTemplate: false, createdAt: '', updatedAt: '' });
    fixture.componentInstance.items.set([
      { id: 'i1', listId: 'list-1', text: 'Eggs', count: 1, isChecked: false, createdAt: '', updatedAt: '' },
      {
        id: 'i2',
        listId: 'list-1',
        text: 'Longer item name to verify alignment',
        count: 12,
        isChecked: false,
        createdAt: '',
        updatedAt: '',
      },
    ]);
    fixture.detectChanges();

    const root: unknown = fixture.nativeElement;
    expect(root instanceof HTMLElement).toBe(true);
    if (!(root instanceof HTMLElement)) {
      throw new Error('Expected root HTMLElement');
    }

    const itemRows = Array.from(root.querySelectorAll('.item-row'));
    expect(itemRows.length).toBe(2);

    for (const row of itemRows) {
      if (!(row instanceof HTMLElement)) {
        throw new Error('Expected item row HTMLElement');
      }

      const spacer: Element | null = row.querySelector('.spacer');
      expect(spacer instanceof HTMLSpanElement).toBe(true);
      if (!(spacer instanceof HTMLSpanElement)) {
        throw new Error('Expected spacer span');
      }

      const countField: Element | null = row.querySelector('.item-count');
      expect(countField instanceof HTMLElement).toBe(true);
      if (!(countField instanceof HTMLElement)) {
        throw new Error('Expected count field element');
      }

      const countFieldMarginTop = Number.parseFloat(window.getComputedStyle(countField).marginTop);
      expect(Number.isFinite(countFieldMarginTop)).toBeTrue();
      expect(countFieldMarginTop).toBeCloseTo(5, 0);

      expect(spacer.nextElementSibling).toBe(countField);

      const countInput: Element | null = row.querySelector('input[aria-label="Count needed"]');
      expect(countInput instanceof HTMLInputElement).toBe(true);
      if (!(countInput instanceof HTMLInputElement)) {
        throw new Error('Expected count input');
      }

      const listItem: Element | null = row.closest('mat-list-item');
      expect(listItem instanceof HTMLElement).toBe(true);
      if (!(listItem instanceof HTMLElement)) {
        throw new Error('Expected mat-list-item container');
      }

      const listItemHeight = Number.parseFloat(window.getComputedStyle(listItem).height);
      expect(Number.isFinite(listItemHeight)).toBeTrue();
      expect(listItemHeight).toBeGreaterThan(55);

      const labels = Array.from(countField.querySelectorAll('label'));
      let countLabel: HTMLElement | null = null;
      for (const label of labels) {
        if (label instanceof HTMLElement && label.textContent?.trim() === 'Count') {
          countLabel = label;
          break;
        }
      }
      expect(countLabel instanceof HTMLElement).toBe(true);
      if (!(countLabel instanceof HTMLElement)) {
        throw new Error('Expected count label');
      }

      const labelRect = countLabel.getBoundingClientRect();
      const itemRect = listItem.getBoundingClientRect();
      expect(labelRect.top + 0.5 >= itemRect.top).toBeTrue();
      expect(labelRect.bottom <= itemRect.bottom + 0.5).toBeTrue();

      expect(window.getComputedStyle(countInput).textAlign).toBe('right');
    }
  });

  it('does not allow exporting templates to PDF', () => {
    const fixture = TestBed.createComponent(ListDetailComponent);
    fixture.componentInstance.list.set({
      id: 't1',
      title: 'Template',
      isTemplate: true,
      createdAt: '',
      updatedAt: '',
    });
    fixture.componentInstance.items.set([]);
    fixture.detectChanges();

    const root: unknown = fixture.nativeElement;
    expect(root instanceof HTMLElement).toBe(true);
    if (!(root instanceof HTMLElement)) {
      throw new Error('Expected root HTMLElement');
    }

    const exportButton: Element | null = root.querySelector('button[aria-label="Export PDF"]');
    expect(exportButton).toBeNull();

    fixture.componentInstance.exportPdf();
    expect(pdfCalls.length).toBe(0);
  });
});
