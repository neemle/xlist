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
    expect(createReq.request.body).toEqual({ text: 'Milk' });
    createReq.flush({ id: 'i1', listId: 'list-1', text: 'Milk', isChecked: false, createdAt: '', updatedAt: '' });

    const refreshedReq = httpMock.expectOne((req) => req.method === 'GET' && req.url === 'http://api.test/lists/list-1/items');
    const items: ApiListItem[] = [
      { id: 'i1', listId: 'list-1', text: 'Milk', isChecked: false, createdAt: '', updatedAt: '' },
    ];
    refreshedReq.flush(items);
    fixture.detectChanges();

    expect(fixture.componentInstance.newItemControl.value).toBe('');
    const itemText: Element | null = root.querySelector('.item-text');
    expect(itemText instanceof HTMLElement).toBe(true);
    if (itemText instanceof HTMLElement) {
      expect(itemText.textContent?.trim()).toBe('Milk');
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
