import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthStore } from '../core/auth/auth.store';
import { LoadingService } from '../core/http/loading.service';

@Component({
  selector: 'xlist-shell',
  imports: [MatToolbarModule, MatButtonModule, MatIconModule, MatProgressBarModule, RouterOutlet, RouterLink],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  private readonly authStore = inject(AuthStore);
  private readonly loadingService = inject(LoadingService);
  private readonly router = inject(Router);

  readonly user = this.authStore.user;
  readonly isLoading = this.loadingService.isLoading;

  logout(): void {
    this.authStore.logout();
    void this.router.navigate(['/login']);
  }
}

