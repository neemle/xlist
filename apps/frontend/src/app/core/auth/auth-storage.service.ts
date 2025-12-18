import { Injectable } from '@angular/core';
import type { ApiUser } from '../api/api-types';

const TOKEN_KEY = 'xlist_access_token';
const USER_KEY = 'xlist_user';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiUser(value: unknown): value is ApiUser {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value['id'] === 'string' && typeof value['email'] === 'string';
}

@Injectable({ providedIn: 'root' })
export class AuthStorageService {
  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    if (typeof token !== 'string') {
      return null;
    }
    const trimmed = token.trim();
    return trimmed ? trimmed : null;
  }

  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  getUser(): ApiUser | null {
    const json = localStorage.getItem(USER_KEY);
    if (typeof json !== 'string') {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(json);
      return isApiUser(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  setUser(user: ApiUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  clearUser(): void {
    localStorage.removeItem(USER_KEY);
  }
}
