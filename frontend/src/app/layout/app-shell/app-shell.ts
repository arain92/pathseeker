import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { CommunicationService } from '../../core/communication/communication.service';
import { PreferencesControl } from '../../shared/preferences/preferences-control';

@Component({
  selector: 'app-app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, PreferencesControl],
  templateUrl: './app-shell.html',
  styleUrl: './shell.scss',
})
export class AppShell implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly communication = inject(CommunicationService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    if (this.auth.authenticated()) {
      this.communication.refreshUnreadCount();
    }
  }

  protected initials(name?: string): string {
    if (!name) return 'PS';
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase() || 'PS';
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: () => {
        localStorage.removeItem('pathseeker_token');
        void this.router.navigateByUrl('/');
      },
    });
  }
}
