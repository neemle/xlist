import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-base-url.token';
import { ItemsApiService } from './items-api.service';

describe(ItemsApiService.name, () => {
  let service: ItemsApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ItemsApiService,
        { provide: API_BASE_URL, useValue: 'http://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(ItemsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('searchItems() uses q param', () => {
    service.searchItems('milk').subscribe();
    const req = httpMock.expectOne((r) => r.url === 'http://api.test/items/search' && r.params.get('q') === 'milk');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('createItem() posts text and count to /lists/:id/items', () => {
    service.createItem('list-1', 'Milk', 2).subscribe();
    const req = httpMock.expectOne('http://api.test/lists/list-1/items');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ text: 'Milk', count: 2 });
    req.flush({ id: 'i1', listId: 'list-1', text: 'Milk', count: 2, isChecked: false, createdAt: '', updatedAt: '' });
  });

  it('updateItem() supports updating count', () => {
    service.updateItem('i1', { count: 5 }).subscribe();
    const req = httpMock.expectOne('http://api.test/items/i1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ count: 5 });
    req.flush({ id: 'i1', listId: 'list-1', text: 'Milk', count: 5, isChecked: false, createdAt: '', updatedAt: '' });
  });

  it('extractToTemplate() posts to /items/extract-to-template', () => {
    service.extractToTemplate({ itemIds: ['a'], title: 'T' }).subscribe();
    const req = httpMock.expectOne('http://api.test/items/extract-to-template');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ itemIds: ['a'], title: 'T' });
    req.flush({ id: 'l', title: 'T', isTemplate: true, createdAt: '', updatedAt: '' });
  });

  it('extractToList() posts to /items/extract-to-list', () => {
    service.extractToList({ itemIds: ['a'], title: 'L' }).subscribe();
    const req = httpMock.expectOne('http://api.test/items/extract-to-list');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ itemIds: ['a'], title: 'L' });
    req.flush({ id: 'l', title: 'L', isTemplate: false, createdAt: '', updatedAt: '' });
  });
});
