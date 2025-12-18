import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { catchError, combineLatest, distinctUntilChanged, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ItemsApiService } from '../core/api/items-api.service';
import { ListsApiService } from '../core/api/lists-api.service';
import type { ApiList } from '../core/api/api-types';
import { PdfService } from '../pdf/pdf.service';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { TextPromptDialogComponent } from '../shared/text-prompt-dialog.component';

@Component({
  selector: 'xlist-lists-page',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  templateUrl: './lists-page.component.html',
  styleUrl: './lists-page.component.scss',
})
export class ListsPageComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly listsApi = inject(ListsApiService);
  private readonly itemsApi = inject(ItemsApiService);
  private readonly pdfService = inject(PdfService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  private readonly listsRefresh$ = new Subject<void>();
  private readonly templatesRefresh$ = new Subject<void>();

  readonly listsSearchControl = new FormControl<string>('', { nonNullable: true });
  readonly templatesSearchControl = new FormControl<string>('', { nonNullable: true });

  readonly lists = signal<ApiList[]>([]);
  readonly templates = signal<ApiList[]>([]);

  readonly listsLoading = signal(false);
  readonly templatesLoading = signal(false);

  constructor() {
    this.bindListStream({
      isTemplate: false,
      searchControl: this.listsSearchControl,
      refresh$: this.listsRefresh$,
      target: this.lists,
      loading: this.listsLoading,
    });
    this.bindListStream({
      isTemplate: true,
      searchControl: this.templatesSearchControl,
      refresh$: this.templatesRefresh$,
      target: this.templates,
      loading: this.templatesLoading,
    });
  }

  openList(id: string): void {
    void this.router.navigate(['/app/list', id]);
  }

  clearSearch(isTemplate: boolean): void {
    if (isTemplate) {
      this.templatesSearchControl.setValue('');
      this.templatesRefresh$.next();
      return;
    }
    this.listsSearchControl.setValue('');
    this.listsRefresh$.next();
  }

  createList(): void {
    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: { title: 'New list', label: 'Title', required: true, confirmText: 'Create' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : '')),
        switchMap((title) => {
          if (!title) {
            return of(null);
          }
          return this.listsApi.createList(title).pipe(
            finalize(() => this.listsRefresh$.next()),
            map((list) => list),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          if (!list) {
            return;
          }
          this.snackBar.open('List created', 'Dismiss', { duration: 2500 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  editList(event: MouseEvent, list: ApiList): void {
    event.stopPropagation();
    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: { title: 'Edit list', label: 'Title', initialValue: list.title, required: true, confirmText: 'Save' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : '')),
        switchMap((title) => {
          if (!title || title === list.title) {
            return of(null);
          }
          return this.listsApi.updateList(list.id, title).pipe(
            finalize(() => this.listsRefresh$.next()),
            map((updated) => updated),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          if (!updated) {
            return;
          }
          this.snackBar.open('List updated', 'Dismiss', { duration: 2500 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  deleteList(event: MouseEvent, list: ApiList): void {
    event.stopPropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete list',
        message: `Delete "${list.title}"? This cannot be undone.`,
        confirmText: 'Delete',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(
        switchMap((confirmed) => {
          if (confirmed !== true) {
            return of(null);
          }
          return this.listsApi.deleteList(list.id).pipe(
            finalize(() => {
              this.listsRefresh$.next();
              this.templatesRefresh$.next();
            }),
            map(() => true),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (deleted) => {
          if (!deleted) {
            return;
          }
          this.snackBar.open('List deleted', 'Dismiss', { duration: 2500 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  copyToTemplate(event: MouseEvent, list: ApiList): void {
    event.stopPropagation();
    this.listsApi
      .copyToTemplate(list.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.templatesRefresh$.next();
          this.snackBar.open('Copied to templates', 'Dismiss', { duration: 2500 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  moveToTemplate(event: MouseEvent, list: ApiList): void {
    event.stopPropagation();
    this.listsApi
      .moveToTemplate(list.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.listsRefresh$.next();
          this.templatesRefresh$.next();
          this.snackBar.open('Moved to templates', 'Dismiss', { duration: 2500 });
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  createListFromTemplate(event: MouseEvent, template: ApiList): void {
    event.stopPropagation();
    const dialogRef = this.dialog.open(TextPromptDialogComponent, {
      data: {
        title: 'Create list from template',
        label: 'New list name',
        initialValue: template.title,
        required: true,
        confirmText: 'Create',
      },
    });

    dialogRef
      .afterClosed()
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : '')),
        switchMap((title) => {
          if (!title) {
            return of(null);
          }
          return this.listsApi.createFromTemplate(template.id, title).pipe(
            finalize(() => this.listsRefresh$.next()),
            map((list) => list),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          if (!list) {
            return;
          }
          this.snackBar.open('List created', 'Dismiss', { duration: 2500 });
          void this.router.navigate(['/app/list', list.id]);
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  exportList(event: MouseEvent, list: ApiList): void {
    event.stopPropagation();
    combineLatest([this.listsApi.getList(list.id), this.itemsApi.getItems(list.id)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([fullList, items]) => {
          this.pdfService.downloadList(fullList, items);
        },
        error: () => {
          // Error via interceptor.
        },
      });
  }

  private bindListStream(input: {
    isTemplate: boolean;
    searchControl: FormControl<string>;
    refresh$: Subject<void>;
    target: { set: (value: ApiList[]) => void };
    loading: { set: (value: boolean) => void };
  }): void {
    const query$ = input.searchControl.valueChanges.pipe(
      startWith(input.searchControl.value),
      map((value) => value.trim()),
      distinctUntilChanged(),
    );
    const refresh$ = input.refresh$.pipe(startWith(undefined));

    combineLatest([query$, refresh$])
      .pipe(
        map(([query]) => query),
        switchMap((query) => {
          input.loading.set(true);
          const req$ = query
            ? this.listsApi.searchLists(query, input.isTemplate)
            : this.listsApi.getLists(input.isTemplate);
          return req$.pipe(
            catchError(() => of([])),
            finalize(() => input.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lists) => input.target.set(lists),
        error: () => {
          input.loading.set(false);
        },
      });
  }
}
