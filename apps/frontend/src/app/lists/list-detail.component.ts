import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, type ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, distinctUntilChanged, EMPTY, finalize, map, startWith, switchMap } from 'rxjs';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { ItemsApiService } from '../core/api/items-api.service';
import { ListsApiService } from '../core/api/lists-api.service';
import { PdfService } from '../pdf/pdf.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { TextPromptDialogComponent } from '../shared/text-prompt-dialog.component';

function integerValidator(): ValidatorFn {
  return (control) => {
    const value: unknown = control.value;
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      return { integer: true };
    }
    return null;
  };
}

@Component({
  selector: 'xlist-list-detail',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatListModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  templateUrl: './list-detail.component.html',
  styleUrl: './list-detail.component.scss',
})
export class ListDetailComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly listsApi = inject(ListsApiService);
  private readonly itemsApi = inject(ItemsApiService);
  private readonly pdfService = inject(PdfService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly list = signal<ApiList | null>(null);
  readonly items = signal<ApiListItem[]>([]);
  readonly adding = signal(false);

  readonly multiSelectMode = signal(false);
  readonly selectedIds = signal<Set<string>>(new Set());

  readonly newItemControl = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  readonly newItemCountControl = new FormControl<number>(1, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.max(9999), integerValidator()],
  });

  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  private readonly searchQuery = toSignal(this.searchControl.valueChanges.pipe(startWith(this.searchControl.value)), {
    initialValue: '',
  });

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const all = this.items();
    if (!q) {
      return all;
    }
    return all.filter((item) => item.text.toLowerCase().includes(q));
  });

  readonly selectedCount = computed(() => this.selectedIds().size);

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        switchMap((id) => {
          if (typeof id !== 'string' || !id) {
            return EMPTY;
          }
          return combineLatest([this.listsApi.getList(id), this.itemsApi.getItems(id)]).pipe(
            catchError(() => {
              this.snackBar.open('List not found', 'Dismiss', { duration: 3000 });
              void this.router.navigate(['/app/lists']);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ([list, items]) => {
          this.list.set(list);
          this.items.set(items);
          this.clearSelection();
        },
      });
  }

  goBack(): void {
    void this.router.navigate(['/app/lists']);
  }

  exportPdf(): void {
    const list = this.list();
    if (!list || list.isTemplate) {
      return;
    }
    this.pdfService.downloadList(list, this.items());
  }

  onNewItemSubmit(event: Event): void {
    event.preventDefault();
    this.addItem();
  }

  addItem(): void {
    const list = this.list();
    const text = this.newItemControl.value.trim();
    const count = this.newItemCountControl.value;
    if (!list || !text || this.adding() || this.newItemControl.invalid || this.newItemCountControl.invalid) {
      this.newItemControl.markAsTouched();
      this.newItemCountControl.markAsTouched();
      return;
    }
    this.adding.set(true);

    this.itemsApi
      .createItem(list.id, text, count)
      .pipe(
        switchMap(() => this.itemsApi.getItems(list.id)),
        finalize(() => this.adding.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (items) => {
          this.items.set(items);
          this.newItemControl.setValue('');
          this.newItemCountControl.setValue(1);
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  setChecked(item: ApiListItem, checked: boolean): void {
    this.itemsApi
      .updateItem(item.id, { isChecked: checked })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.items.update((items) => items.map((i) => (i.id === updated.id ? updated : i)));
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  setCount(item: ApiListItem, value: string): void {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      this.snackBar.open('Count must be an integer ≥ 1', 'Dismiss', { duration: 2500 });
      return;
    }

    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 9999) {
      this.snackBar.open('Count must be between 1 and 9999', 'Dismiss', { duration: 2500 });
      return;
    }

    if (parsed === item.count) {
      return;
    }

    this.itemsApi
      .updateItem(item.id, { count: parsed })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.items.update((items) => items.map((i) => (i.id === updated.id ? updated : i)));
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  editItem(item: ApiListItem): void {
    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: { title: 'Edit item', label: 'Text', initialValue: item.text, required: true, confirmText: 'Save' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : '')),
        switchMap((text) => {
          if (!text || text === item.text) {
            return EMPTY;
          }
          return this.itemsApi.updateItem(item.id, { text });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.items.update((items) => items.map((i) => (i.id === updated.id ? updated : i)));
          this.snackBar.open('Item updated', 'Dismiss', { duration: 2000 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  deleteItem(item: ApiListItem): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Delete item', message: `Delete "${item.text}"?`, confirmText: 'Delete' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        switchMap((confirmed) => {
          if (confirmed !== true) {
            return EMPTY;
          }
          return this.itemsApi.deleteItem(item.id).pipe(map(() => item.id));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (deletedId) => {
          this.items.update((items) => items.filter((i) => i.id !== deletedId));
          this.snackBar.open('Item deleted', 'Dismiss', { duration: 2000 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  toggleMultiSelect(): void {
    this.multiSelectMode.update((v) => !v);
    this.clearSelection();
  }

  isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  toggleSelected(id: string): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedIds.set(next);
  }

  extractToTemplate(): void {
    const list = this.list();
    if (!list) {
      return;
    }
    const itemIds = [...this.selectedIds()];
    if (itemIds.length === 0) {
      return;
    }

    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: { title: 'Template title (optional)', label: 'Title', required: false, confirmText: 'Extract' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        switchMap((value) => {
          const title = typeof value === 'string' ? value.trim() : undefined;
          return this.itemsApi.extractToTemplate({ itemIds, title });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (newList) => {
          this.snackBar.open('Extracted to template', 'Dismiss', { duration: 2500 });
          void this.router.navigate(['/app/list', newList.id]);
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  extractToList(): void {
    const list = this.list();
    if (!list) {
      return;
    }
    const itemIds = [...this.selectedIds()];
    if (itemIds.length === 0) {
      return;
    }

    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: { title: 'New list title', label: 'Title', required: true, confirmText: 'Extract' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : '')),
        switchMap((title) => {
          if (!title) {
            return EMPTY;
          }
          return this.itemsApi.extractToList({ itemIds, title });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (newList) => {
          this.snackBar.open('Extracted to list', 'Dismiss', { duration: 2500 });
          void this.router.navigate(['/app/list', newList.id]);
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  private clearSelection(): void {
    this.selectedIds.set(new Set());
  }
}
