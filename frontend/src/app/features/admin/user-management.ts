import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminUser } from '../../core/admin/admin.models';
import { AdminService } from '../../core/admin/admin.service';
import { downloadCsv } from '../../shared/export/csv.util';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-user-management',
  imports: [FormsModule],
  template: `
    <header>
      <div>
        <p class="eyebrow">Accounts</p>
        <h1>User management</h1>
        <p>{{ total() }} registered accounts</p>
      </div>
      <div class="controls">
        <form (submit)="$event.preventDefault(); load()">
          <input name="search" [(ngModel)]="search" placeholder="Search name or email">
          <select name="role" [(ngModel)]="role">
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="graduate">Graduates</option>
            <option value="professional">Professionals</option>
            <option value="admin">Administrators</option>
          </select>
          <button type="submit">Filter</button>
        </form>
        <button class="export-btn" type="button" [disabled]="!users().length" (click)="exportCsv()">Export CSV</button>
      </div>
    </header>

    @if (message()) {
      <p role="status">{{ message() }}</p>
    }

    @if (!users().length) {
      <section class="empty"><h2>No users matched.</h2></section>
    } @else {
      <div class="table">
        <div class="thead"><b>User</b><b>Role</b><b>Career stage</b><b>Status</b><b>Action</b></div>
        @for (user of users(); track user.id) {
          <article>
            <div>
              <span class="avatar"><svg class="ui-icon" aria-hidden="true"><use href="#icon-user"/></svg></span>
              <span><b>{{ user.name }}</b><small>{{ user.email }}</small></span>
            </div>
            <span>{{ user.role }}</span>
            <span>{{ user.profile?.education_level || user.profile?.country || 'Not provided' }}</span>
            <b [class.active]="user.is_active">{{ user.is_active ? 'Active' : 'Inactive' }}</b>
            <button type="button" (click)="toggle(user)">{{ user.is_active ? 'Deactivate' : 'Activate' }}</button>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    header{display:flex;justify-content:space-between;align-items:end;gap:1rem;flex-wrap:wrap;margin-bottom:2rem}
    h1{font-size:clamp(2.2rem,5vw,3.8rem);margin:.3rem 0}
    header p{color:var(--text-secondary)}
    .controls{display:flex;gap:.55rem;align-items:center;flex-wrap:wrap}
    form{display:flex;gap:.5rem;flex-wrap:wrap}
    input,select,button{border:1px solid var(--border);background:var(--surface);color:inherit;border-radius:.55rem;padding:.65rem}
    .export-btn{border-color:var(--brand-primary);color:var(--brand-primary);font-weight:750}
    .export-btn:hover:not(:disabled){background:color-mix(in srgb,var(--brand-primary) 10%,var(--surface))}
    .table{border:1px solid var(--border);border-radius:1rem;overflow:hidden;background:var(--surface)}
    .thead,article{display:grid;grid-template-columns:1.5fr .6fr 1fr .55fr .65fr;gap:1rem;align-items:center;padding:1rem}
    .thead{background:var(--bg-secondary);font-size:.78rem;text-transform:uppercase}
    article{border-top:1px solid var(--border)}
    article>div{display:flex;gap:.7rem;align-items:center}
    .avatar{display:grid;place-items:center;width:2.4rem;height:2.4rem;border-radius:50%;background:var(--brand-primary);color:white;flex:0 0 auto}
    small{display:block;color:var(--text-secondary)}
    .active{color:var(--success)}
    article button{cursor:pointer}
    @media(max-width:850px){header{display:block}.controls{margin-top:1rem}.thead{display:none}article{grid-template-columns:1fr 1fr}article>div{grid-column:1/-1}}
  `],
})
export class UserManagement implements OnInit {
  private readonly service = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly total = signal(0);
  protected readonly message = signal('');
  protected search = '';
  protected role = '';

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.service.users(this.search, this.role).subscribe({
      next: (page) => {
        this.users.set(page.data);
        this.total.set(page.total);
      },
      error: () => this.message.set('Users could not be loaded.'),
    });
  }

  protected toggle(user: AdminUser): void {
    this.service.setActive(user.id, !user.is_active).subscribe({
      next: (updated) => {
        this.users.update((items) =>
          items.map((item) => (item.id === updated.id ? { ...item, is_active: updated.is_active } : item))
        );
        const msg = updated.is_active ? 'User activated.' : 'User deactivated and active sessions revoked.';
        this.message.set(msg);
        this.toast.show(msg);
      },
      error: (error) => this.message.set(error.error?.message || 'User status could not be changed.'),
    });
  }

  protected exportCsv(): void {
    const rows = this.users().map((u) => [
      u.id,
      u.name,
      u.email,
      u.role,
      u.profile?.education_level ?? '',
      u.profile?.country ?? '',
      u.is_active ? 'Active' : 'Inactive',
      u.created_at,
    ]);
    downloadCsv('pathseeker-users.csv', ['ID', 'Name', 'Email', 'Role', 'Education Level', 'Country', 'Status', 'Created At'], rows);
    this.toast.show(`Exported ${rows.length} users to CSV.`);
  }
}
