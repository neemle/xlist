import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthStore } from '../auth/auth.store';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractHttpErrorMessage(err: HttpErrorResponse): string {
  if (typeof err.error === 'string' && err.error.trim()) {
    return err.error.trim();
  }
  if (err.error && typeof err.error === 'object') {
    if (!isRecord(err.error)) {
      return 'Request failed';
    }
    const message = err.error['message'];
    if (typeof message === 'string' && message.trim()) {
      return message.trim();
    }
    if (Array.isArray(message) && message.every((m) => typeof m === 'string')) {
      const joined = message.map((m) => m.trim()).filter((m) => m.length > 0).join('\n');
      if (joined) {
        return joined;
      }
    }
  }
  if (typeof err.message === 'string' && err.message.trim()) {
    return err.message.trim();
  }
  return 'Request failed';
}

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);
  const authStore = inject(AuthStore);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse) {
        const message = extractHttpErrorMessage(err);
        snackBar.open(message, 'Dismiss', { duration: 4000 });
        if (err.status === 401) {
          authStore.logout();
          void router.navigate(['/login']);
        }
      } else {
        snackBar.open('Unexpected error', 'Dismiss', { duration: 4000 });
      }
      return throwError(() => err);
    }),
  );
};
