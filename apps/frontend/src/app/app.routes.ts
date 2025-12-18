import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app' },
  {
    path: 'login',
    loadComponent: () => import('./auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register-page.component').then((m) => m.RegisterPageComponent),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./shell/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'lists' },
      {
        path: 'lists',
        loadComponent: () => import('./lists/lists-page.component').then((m) => m.ListsPageComponent),
      },
      {
        path: 'list/:id',
        loadComponent: () => import('./lists/list-detail.component').then((m) => m.ListDetailComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'app' },
];
