import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PreferencesControl } from '../../shared/preferences/preferences-control';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, PreferencesControl],
  template: `<div class="admin">
    <aside>
      <div class="brand">
        <svg class="brand-mark" aria-hidden="true"><use href="#ps-logo"/></svg>
        <span>PathSeeker<small>Operations console</small></span>
      </div>
      <p>Platform</p>
      <nav aria-label="Admin navigation">
        <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"><svg class="ui-icon"><use href="#icon-home"/></svg>Dashboard</a>
        <a routerLink="/admin/users" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-users"/></svg>Users</a>
        <a routerLink="/admin/careers" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-briefcase"/></svg>Career catalogue</a>
        <a routerLink="/admin/quiz" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-quiz"/></svg>Assessment</a>
        <a routerLink="/admin/resources" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-file"/></svg>Resources</a>
        <a routerLink="/admin/media" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-play"/></svg>Multimedia</a>
        <a routerLink="/admin/stories" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-story"/></svg>Moderation</a>
        <a routerLink="/admin/feedback" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-message"/></svg>Feedback</a>
        <a routerLink="/admin/announcements" routerLinkActive="active"><svg class="ui-icon"><use href="#icon-megaphone"/></svg>Announcements</a>
      </nav>
      <a class="exit" routerLink="/">← View public website</a>
    </aside>
    <section>
      <header>
        <span>ADMIN / CONTROL PLANE</span>
        <div class="admin-actions">
          <app-preferences-control/>
          <a routerLink="/"><svg class="ui-icon"><use href="#icon-home"/></svg>View website</a>
          <a routerLink="/app"><svg class="ui-icon"><use href="#icon-passport"/></svg>User workspace</a>
          <a routerLink="/admin/profile"><svg class="ui-icon"><use href="#icon-user"/></svg>Update profile</a>
          <button type="button" (click)="logout()"><svg class="ui-icon"><use href="#icon-logout"/></svg>Sign out</button>
        </div>
      </header>
      <main id="main-content"><router-outlet/></main>
    </section>
  </div>`,
  styles: [`
    .admin{min-height:100vh;display:grid;grid-template-columns:255px minmax(0,1fr);background:var(--bg-primary)}
    aside{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:1.2rem;background:var(--surface-elevated);color:var(--text-primary);border-right:1px solid var(--border);overflow-y:auto;padding-bottom:3.8rem}
    .brand{display:flex;align-items:center;gap:.7rem;padding:.35rem}
    .brand-mark{width:2.25rem;height:2.25rem;color:var(--brand-primary)}
    .brand span{font-weight:850}
    .brand small{display:block;color:var(--text-secondary);font:600 .55rem monospace;text-transform:uppercase}
    aside>p{margin:2rem .55rem .55rem;color:var(--text-secondary);font:700 .58rem monospace;text-transform:uppercase;letter-spacing:.15em}
    nav{display:grid;gap:.12rem}
    nav a{display:flex;gap:.75rem;padding:.64rem .7rem;border:1px solid transparent;border-radius:.72rem;color:var(--text-secondary);text-decoration:none;font-size:.76rem}
    nav a .ui-icon{width:1.1rem;height:1.1rem;color:var(--brand-primary)}
    nav a.active,nav a:hover{color:var(--brand-primary);border-color:color-mix(in srgb,var(--brand-primary) 28%,transparent);background:color-mix(in srgb,var(--brand-primary) 11%,transparent)}
    .exit{margin-top:auto;padding-top:1rem;color:var(--text-secondary);text-decoration:none;font-size:.72rem}
    .exit:hover{color:var(--brand-primary)}
    .admin>section{min-width:0}
    .admin>section>header{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap;padding:.6rem 1.6rem;border-bottom:1px solid var(--border);background:color-mix(in srgb,var(--bg-primary) 84%,transparent);backdrop-filter:blur(10px)}
    header span{color:var(--text-secondary);font:700 .6rem monospace;letter-spacing:.12em}
    .admin-actions{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
    .admin-actions a,.admin-actions button{display:flex;align-items:center;gap:.4rem;padding:.48rem .65rem;border:1px solid var(--border);border-radius:.45rem;background:var(--surface);color:var(--text-primary);font:inherit;font-size:.72rem;text-decoration:none;cursor:pointer}
    .admin-actions a:hover,.admin-actions button:hover{border-color:var(--border-strong);background:var(--surface-elevated)}
    .admin main{width:min(100%,1600px);padding:1.7rem;margin:auto}
    @media(max-width:1024px){
      .admin{grid-template-columns:1fr}
      aside{position:static;height:auto;padding:.8rem;border-right:0;border-bottom:1px solid var(--border)}
      aside>p,.exit{display:none}
      nav{display:flex;overflow-x:auto;gap:.35rem;margin-top:.7rem}
      nav a{flex:0 0 auto;padding:.5rem .7rem}
      nav a .ui-icon{display:none}
      .admin>section>header{padding:.55rem .9rem}
      .admin>section>header>span{display:none}
      .admin main{padding:1rem}
    }
  `],
})
export class AdminShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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
