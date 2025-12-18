import { HttpClient, HttpParams } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import type { ApiList } from './api-types';

@Injectable({ providedIn: 'root' })
export class ListsApiService {
  constructor(
    private readonly http: HttpClient,
    @Inject(API_BASE_URL) private readonly apiBaseUrl: string,
  ) {}

  getLists(isTemplate: boolean): Observable<ApiList[]> {
    const params = new HttpParams().set('isTemplate', isTemplate ? '1' : '0');
    return this.http.get<ApiList[]>(`${this.apiBaseUrl}/lists`, { params });
  }

  searchLists(query: string, isTemplate: boolean): Observable<ApiList[]> {
    const params = new HttpParams().set('q', query).set('isTemplate', isTemplate ? '1' : '0');
    return this.http.get<ApiList[]>(`${this.apiBaseUrl}/lists/search`, { params });
  }

  getList(id: string): Observable<ApiList> {
    return this.http.get<ApiList>(`${this.apiBaseUrl}/lists/${encodeURIComponent(id)}`);
  }

  createList(title: string): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/lists`, { title });
  }

  updateList(id: string, title: string): Observable<ApiList> {
    return this.http.put<ApiList>(`${this.apiBaseUrl}/lists/${encodeURIComponent(id)}`, { title });
  }

  deleteList(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/lists/${encodeURIComponent(id)}`);
  }

  copyToTemplate(id: string): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/lists/${encodeURIComponent(id)}/copy-to-template`, {});
  }

  moveToTemplate(id: string): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/lists/${encodeURIComponent(id)}/move-to-template`, {});
  }

  createFromTemplate(templateId: string, title: string): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/lists/${encodeURIComponent(templateId)}/create-from-template`, {
      title,
    });
  }
}
