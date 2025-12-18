import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendingRequests = signal(0);

  readonly isLoading = computed(() => this.pendingRequests() > 0);

  increment(): void {
    this.pendingRequests.update((count) => count + 1);
  }

  decrement(): void {
    this.pendingRequests.update((count) => (count > 0 ? count - 1 : 0));
  }
}

