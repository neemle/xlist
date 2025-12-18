import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-base-url.token';
import { ListsApiService } from './lists-api.service';

describe(ListsApiService.name, () => {
  let service: ListsApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ListsApiService,
        { provide: API_BASE_URL, useValue: 'http://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(ListsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getLists() uses isTemplate=0|1', () => {
    service.getLists(false).subscribe();
    const req1 = httpMock.expectOne((r) => r.url === 'http://api.test/lists' && r.params.get('isTemplate') === '0');
    expect(req1.request.method).toBe('GET');
    req1.flush([]);

    service.getLists(true).subscribe();
    const req2 = httpMock.expectOne((r) => r.url === 'http://api.test/lists' && r.params.get('isTemplate') === '1');
    expect(req2.request.method).toBe('GET');
    req2.flush([]);
  });

  it('searchLists() uses q and isTemplate params', () => {
    service.searchLists('abc', true).subscribe();
    const req = httpMock.expectOne(
      (r) => r.url === 'http://api.test/lists/search' && r.params.get('q') === 'abc' && r.params.get('isTemplate') === '1',
    );
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('createFromTemplate() posts to /lists/:id/create-from-template', () => {
    service.createFromTemplate('template-1', 'From template').subscribe();
    const req = httpMock.expectOne('http://api.test/lists/template-1/create-from-template');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ title: 'From template' });
    req.flush({ id: 'l', title: 'From template', isTemplate: false, createdAt: '', updatedAt: '' });
  });
});
