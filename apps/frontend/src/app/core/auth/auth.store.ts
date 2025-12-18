import { Injectable, computed, signal } from '@angular/core';
import type { ApiAuthResponse, ApiUser } from '../api/api-types';
import { AuthStorageService } from './auth-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly tokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<ApiUser | null>(null);

  readonly token = computed(() => this.tokenSignal());
  readonly user = computed(() => this.userSignal());

  isAuthenticated(): boolean {
    return this.tokenSignal() !== null;
  }

  constructor(private readonly storage: AuthStorageService) {
    this.tokenSignal.set(this.storage.getToken());
    this.userSignal.set(this.storage.getUser());
  }

  setAuth(auth: ApiAuthResponse): void {
    this.storage.setToken(auth.accessToken);
    this.storage.setUser(auth.user);
    this.tokenSignal.set(auth.accessToken);
    this.userSignal.set(auth.user);
  }

  logout(): void {
    this.storage.clearToken();
    this.storage.clearUser();
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }
}
