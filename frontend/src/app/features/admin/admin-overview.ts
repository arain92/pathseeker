import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminDashboard } from '../../core/admin/admin.models';
import { AdminService } from '../../core/admin/admin.service';

@Component({
  selector: 'app-admin-overview',
  template: `
    <header>
      <p class="eyebrow">Administration</p>
      <h1>Platform operations</h1>
      <p>Every number below is aggregated from PathSeeker’s database.</p>
    </header>

    @if (data(); as view) {
      <div class="kpis">
        @for (item of entries(view.kpis); track item[0]) {
          <article [attr.data-key]="item[0]">
            <span>{{ item[0].replaceAll('_', ' ') }}</span>
            <strong>{{ item[1] }}</strong>
          </article>
        }
      </div>

      <div class="columns">
        <section>
          <p class="eyebrow">Users by role</p>
          <h2>Career stages</h2>
          @for (role of entries(view.users_by_role); track role[0]) {
            <div class="bar">
              <span>{{ role[0] }}</span>
              <i><b [style.width.%]="view.kpis.users ? (role[1] / view.kpis.users) * 100 : 0"></b></i>
              <strong>{{ role[1] }}</strong>
            </div>
          }
        </section>

        <section>
          <p class="eyebrow">Internal engagement</p>
          <h2>Top explored careers</h2>
          @for (item of view.top_careers; track item.id) {
            <div class="row">
              <span><b>{{ item.title }}</b><small>{{ item.domain.name }}</small></span>
              <strong>{{ item.engagement ?? 0 }}</strong>
            </div>
          }
          @if (!view.top_careers.length) {
            <p class="muted">No career views recorded yet.</p>
          }
        </section>
      </div>

      <section class="registrations">
        <div class="reg-head">
          <div>
            <p class="eyebrow">Last 30 days</p>
            <h2>Registrations</h2>
          </div>
          <small class="muted">Peak day: {{ maxRegistrations() }} users</small>
        </div>
        @if (view.registrations.length) {
          <div class="chart-bars">
            @for (day of view.registrations; track day.day) {
              <div class="col" [title]="day.day + ' · ' + day.total + ' registrations'">
                <small class="count">{{ day.total }}</small>
                <span class="bar-fill" [style.height.px]="barHeight(day.total)"></span>
                <small class="day-label">{{ day.day.slice(5) }}</small>
              </div>
            }
          </div>
        } @else {
          <p class="muted">No registrations recorded in the last 30 days.</p>
        }
      </section>
    } @else {
      <p>{{ error() || 'Loading administrator analytics…' }}</p>
    }
  `,
  styles: [`
    header h1{font-size:clamp(2.4rem,5vw,4rem);letter-spacing:-.05em;margin:.3rem 0}
    header>p:last-child,.muted{color:var(--text-secondary)}
    .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin:2rem 0}
    .kpis article,section{border:1px solid var(--border);border-radius:1rem;background:var(--surface);padding:1.3rem}
    .kpis article{border-top:3px solid var(--brand-primary)}
    .kpis article[data-key='pending_stories'],.kpis article[data-key='unresolved_feedback']{border-top-color:var(--accent)}
    .kpis article[data-key='active_users'],.kpis article[data-key='quiz_attempts']{border-top-color:var(--success)}
    .kpis span{text-transform:capitalize;color:var(--text-secondary);font-size:.78rem;font-weight:700}
    .kpis strong{display:block;font-size:2.1rem;margin-top:.25rem;color:var(--brand-primary)}
    .columns{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
    .bar,.row{display:grid;grid-template-columns:110px 1fr 40px;align-items:center;gap:.7rem;margin:.8rem 0}
    .bar span{text-transform:capitalize;font-weight:650}
    .bar i{height:8px;background:var(--bg-secondary);border-radius:1rem;overflow:hidden}
    .bar b{display:block;height:100%;background:linear-gradient(90deg,var(--brand-primary),var(--brand-secondary))}
    .row{grid-template-columns:1fr auto;border-top:1px solid var(--border);padding-top:.7rem}
    .row small{display:block;color:var(--text-secondary)}
    .registrations{margin-top:1rem}
    .reg-head{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem;margin-bottom:1rem}
    .reg-head h2{margin:.2rem 0 0}
    .chart-bars{min-height:150px;display:flex;align-items:flex-end;gap:.75rem;padding:1rem;border:1px solid var(--border);border-radius:.85rem;background:var(--bg-secondary);overflow-x:auto}
    .col{min-width:44px;max-width:64px;flex:0 1 56px;display:flex;flex-direction:column;align-items:center;gap:.3rem}
    .col .count{font-size:.75rem;font-weight:800;color:var(--brand-primary)}
    .col .bar-fill{width:100%;background:linear-gradient(180deg,var(--brand-secondary),var(--brand-primary));border-radius:.4rem .4rem 0 0;transition:height .25s ease}
    .col .day-label{font-size:.66rem;font-weight:650;color:var(--text-secondary);white-space:nowrap}
    @media(max-width:900px){.kpis{grid-template-columns:repeat(2,1fr)}.columns{grid-template-columns:1fr}}
    @media(max-width:500px){.kpis{grid-template-columns:1fr}}
  `],
})
export class AdminOverview implements OnInit {
  private readonly service = inject(AdminService);
  protected readonly data = signal<AdminDashboard | null>(null);
  protected readonly error = signal('');

  protected readonly maxRegistrations = computed(() => {
    const rows = this.data()?.registrations ?? [];
    return Math.max(1, ...rows.map((r) => r.total));
  });

  ngOnInit(): void {
    this.service.dashboard().subscribe({
      next: (data) => this.data.set(data),
      error: () => this.error.set('Administrator analytics could not be loaded.'),
    });
  }

  protected barHeight(total: number): number {
    return Math.max(16, Math.round((total / this.maxRegistrations()) * 92));
  }

  protected entries(value: Record<string, number>): [string, number][] {
    return Object.entries(value);
  }
}
