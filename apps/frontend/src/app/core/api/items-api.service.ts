import { HttpClient } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import type { ApiList, ApiListItem } from './api-types';

export interface UpdateItemRequest {
  text?: string;
  count?: number;
  isChecked?: boolean;
}

export interface ExtractToTemplateRequest {
  itemIds: string[];
  title?: string;
}

export interface ExtractToListRequest {
  itemIds: string[];
  title: string;
}

@Injectable({ providedIn: 'root' })
export class ItemsApiService {
  constructor(
    private readonly http: HttpClient,
    @Inject(API_BASE_URL) private readonly apiBaseUrl: string,
  ) {}

  getItems(listId: string): Observable<ApiListItem[]> {
    return this.http.get<ApiListItem[]>(`${this.apiBaseUrl}/lists/${encodeURIComponent(listId)}/items`);
  }

  createItem(listId: string, text: string, count: number): Observable<ApiListItem> {
    return this.http.post<ApiListItem>(`${this.apiBaseUrl}/lists/${encodeURIComponent(listId)}/items`, { text, count });
  }

  updateItem(id: string, input: UpdateItemRequest): Observable<ApiListItem> {
    return this.http.put<ApiListItem>(`${this.apiBaseUrl}/items/${encodeURIComponent(id)}`, input);
  }

  deleteItem(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/items/${encodeURIComponent(id)}`);
  }

  searchItems(query: string): Observable<ApiListItem[]> {
    return this.http.get<ApiListItem[]>(`${this.apiBaseUrl}/items/search`, {
      params: { q: query },
    });
  }

  extractToTemplate(input: ExtractToTemplateRequest): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/items/extract-to-template`, input);
  }

  extractToList(input: ExtractToListRequest): Observable<ApiList> {
    return this.http.post<ApiList>(`${this.apiBaseUrl}/items/extract-to-list`, input);
  }
}
