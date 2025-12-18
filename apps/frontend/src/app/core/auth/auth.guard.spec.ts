import { provideRouter, Router, UrlTree } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { AuthStore } from './auth.store';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let authStore: AuthStore;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });

    authStore = TestBed.inject(AuthStore);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('returns UrlTree to /login when unauthenticated', () => {
    const snapshot = router.routerState.snapshot;
    const result = TestBed.runInInjectionContext(() => authGuard(snapshot.root, snapshot));
    expect(result instanceof UrlTree).toBe(true);
    if (result instanceof UrlTree) {
      expect(router.serializeUrl(result)).toBe('/login');
    }
  });

  it('returns true when authenticated', () => {
    authStore.setAuth({ accessToken: 'token', user: { id: 'u', email: 'a@example.com' } });
    const snapshot = router.routerState.snapshot;
    const result = TestBed.runInInjectionContext(() => authGuard(snapshot.root, snapshot));
    expect(result).toBe(true);
  });
});
