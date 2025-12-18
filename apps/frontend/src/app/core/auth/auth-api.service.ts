import { HttpClient } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api/api-base-url.token';
import type { ApiAuthResponse } from '../api/api-types';

export interface AuthRequest {
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  constructor(
    private readonly http: HttpClient,
    @Inject(API_BASE_URL) private readonly apiBaseUrl: string,
  ) {}

  register(input: AuthRequest): Observable<ApiAuthResponse> {
    return this.http.post<ApiAuthResponse>(`${this.apiBaseUrl}/auth/register`, input);
  }

  login(input: AuthRequest): Observable<ApiAuthResponse> {
    return this.http.post<ApiAuthResponse>(`${this.apiBaseUrl}/auth/login`, input);
  }
}

