import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api/api-base-url.token';
import type { ApiAuthResponse } from '../api/api-types';
import { AuthApiService } from './auth-api.service';

describe(AuthApiService.name, () => {
  let service: AuthApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthApiService,
        { provide: API_BASE_URL, useValue: 'http://api.test' },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('register() posts to /auth/register', (done) => {
    service.register({ email: 'a@example.com', password: 'password-123' }).subscribe({
      next: (r) => {
        expect(r.accessToken).toBe('t');
        expect(r.user.email).toBe('a@example.com');
        done();
      },
      error: (err: unknown) => {
        if (err instanceof Error) {
          done.fail(err);
          return;
        }
        done.fail();
      },
    });

    const req = httpMock.expectOne('http://api.test/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'a@example.com', password: 'password-123' });

    req.flush({ accessToken: 't', user: { id: 'u', email: 'a@example.com' } });
  });

  it('login() posts to /auth/login', (done) => {
    service.login({ email: 'a@example.com', password: 'password-123' }).subscribe({
      next: (r) => {
        expect(r.accessToken).toBe('t');
        expect(r.user.email).toBe('a@example.com');
        done();
      },
      error: (err: unknown) => {
        if (err instanceof Error) {
          done.fail(err);
          return;
        }
        done.fail();
      },
    });

    const req = httpMock.expectOne('http://api.test/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'a@example.com', password: 'password-123' });

    req.flush({ accessToken: 't', user: { id: 'u', email: 'a@example.com' } });
  });
});
