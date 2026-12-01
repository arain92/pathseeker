import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Feedback } from '../../core/communication/communication.models';
import { CommunicationService } from '../../core/communication/communication.service';
import { downloadCsv } from '../../shared/export/csv.util';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-communication-admin',
  imports: [ReactiveFormsModule],
  template: `
    @if (mode === 'feedback') {
      <header>
        <div>
          <p class="eyebrow">Support operations</p>
          <h1>Feedback queue</h1>
        </div>
        <div class="filters">
          <button type="button" (click)="load('')">All</button>
          <button type="button" (click)="load('new')">New</button>
          <button type="button" (click)="load('reviewing')">Reviewing</button>
          <button type="button" (click)="load('resolved')">Resolved</button>
          <button class="export-btn" type="button" [disabled]="!items().length" (click)="exportCsv()">Export CSV</button>
        </div>
      </header>
      @if (message()) {
        <p role="status">{{ message() }}</p>
      }
      @if (analytics(); as stats) {
        <section class="analytics">
          <strong>{{ stats.total }} total</strong> ·
          <strong>{{ stats.response_rate }}% response rate</strong> —
          <span>Queue insights are calculated from live feedback records.</span>
        </section>
      }
      @if (!items().length) {
        <section class="empty"><h2>No feedback in this queue.</h2></section>
      }
      @for (item of items(); track item.id) {
        <article>
          <div>
            <span>{{ item.type }} · {{ item.category }}</span>
            <h2>{{ item.subject }}</h2>
            <p>{{ item.message }}</p>
            <small>{{ item.user?.name }} · {{ item.user?.email }}</small>
          </div>
          <aside>
            <label>Status
              <select #status>
                <option value="new" [selected]="item.status === 'new'">New</option>
                <option value="reviewing" [selected]="item.status === 'reviewing'">Reviewing</option>
                <option value="resolved" [selected]="item.status === 'resolved'">Resolved</option>
                <option value="closed" [selected]="item.status === 'closed'">Closed</option>
              </select>
            </label>
            <label>Priority
              <select #priority>
                <option value="low" [selected]="item.priority === 'low'">Low</option>
                <option value="normal" [selected]="item.priority === 'normal'">Normal</option>
                <option value="high" [selected]="item.priority === 'high'">High</option>
                <option value="urgent" [selected]="item.priority === 'urgent'">Urgent</option>
              </select>
            </label>
            <label>Response
              <textarea #response rows="5" [value]="item.admin_response ?? ''"></textarea>
            </label>
            <button class="button" type="button" (click)="respond(item, status.value, priority.value, response.value)">Save and respond</button>
          </aside>
        </article>
      }
    } @else {
      <header>
        <div>
          <p class="eyebrow">Broadcast</p>
          <h1>Publish an announcement</h1>
          <p>Send a database notification to a specific Career Passport audience.</p>
        </div>
      </header>
      <form [formGroup]="form" (ngSubmit)="announce()">
        <label>Title<input formControlName="title"></label>
        <label>Audience
          <select formControlName="target_role">
            <option value="everyone">Everyone</option>
            <option value="student">Students</option>
            <option value="graduate">Graduates</option>
            <option value="professional">Professionals</option>
          </select>
        </label>
        <label>Message<textarea rows="8" formControlName="message"></textarea></label>
        <label class="check"><input type="checkbox" formControlName="publish"> Publish and notify now</label>
        <button class="button button--primary" [disabled]="form.invalid">Save announcement</button>
        @if (message()) {
          <p role="status">{{ message() }}</p>
        }
      </form>
    }
  `,
  styles: [`
    header{display:flex;justify-content:space-between;align-items:end;gap:1rem;flex-wrap:wrap;margin-bottom:2rem}
    h1{font-size:clamp(2rem,5vw,3.7rem);margin:.3rem 0}
    .filters{display:flex;gap:.45rem;flex-wrap:wrap}
    header button{padding:.6rem .8rem;border:1px solid var(--border);border-radius:.55rem;background:var(--surface);color:inherit}
    .export-btn{border-color:var(--brand-primary);color:var(--brand-primary);font-weight:750}
    .export-btn:hover:not(:disabled){background:color-mix(in srgb,var(--brand-primary) 10%,var(--surface))}
    .analytics{padding:1rem 1.25rem;border:1px solid var(--border);border-radius:.9rem;background:var(--surface);margin-bottom:1rem}
    article{display:grid;grid-template-columns:1fr 330px;gap:2rem;border:1px solid var(--border);background:var(--surface);border-radius:1rem;padding:1.4rem;margin:1rem 0}
    article span,small{color:var(--text-secondary)}
    label{display:grid;gap:.35rem;font-weight:700;margin-bottom:.8rem}
    input,select,textarea{border:1px solid var(--border);background:var(--bg-primary);color:inherit;border-radius:.6rem;padding:.7rem;font:inherit}
    form{max-width:720px;padding:1.5rem;border:1px solid var(--border);background:var(--surface);border-radius:1rem}
    .check{display:flex;grid-template-columns:auto 1fr;justify-content:start}
    @media(max-width:760px){header,article{display:block}.filters{margin-top:1rem}}
  `],
})
export class CommunicationAdmin implements OnInit {
  private readonly service = inject(CommunicationService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  protected readonly mode = inject(ActivatedRoute).snapshot.data['mode'] as 'feedback' | 'announcements';
  protected readonly items = signal<Feedback[]>([]);
  protected readonly analytics = signal<any | null>(null);
  protected readonly message = signal('');
  protected readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    target_role: ['everyone', Validators.required],
    message: ['', [Validators.required, Validators.minLength(10)]],
    publish: [true],
  });

  ngOnInit(): void {
    if (this.mode === 'feedback') {
      this.load();
      this.service.adminFeedbackAnalytics().subscribe({ next: (data) => this.analytics.set(data) });
    }
  }

  protected load(status = ''): void {
    this.service.adminFeedback(status).subscribe({
      next: (items) => this.items.set(items),
      error: () => this.message.set('The feedback queue could not be loaded.'),
    });
  }

  protected respond(item: Feedback, status: string, priority: string, response: string): void {
    this.service.respond(item.id, { status, priority, admin_response: response.trim() || null }).subscribe({
      next: () => {
        this.message.set('Feedback updated and the user was notified.');
        this.toast.show('Feedback response saved and user notified.');
        this.load();
      },
      error: () => this.message.set('The response could not be saved.'),
    });
  }

  protected announce(): void {
    if (this.form.invalid) return;
    this.service.announce(this.form.getRawValue()).subscribe({
      next: () => {
        const msg = this.form.value.publish ? 'Announcement published.' : 'Draft saved.';
        this.message.set(msg);
        this.toast.show(msg);
        this.form.reset({ title: '', target_role: 'everyone', message: '', publish: true });
      },
      error: () => this.message.set('The announcement could not be saved.'),
    });
  }

  protected exportCsv(): void {
    const rows = this.items().map((f) => [
      f.id,
      f.type,
      f.category,
      f.subject,
      f.status,
      f.priority,
      f.user?.name ?? '',
      f.user?.email ?? '',
      f.admin_response ?? '',
      f.created_at,
    ]);
    downloadCsv(
      'pathseeker-feedback.csv',
      ['ID', 'Type', 'Category', 'Subject', 'Status', 'Priority', 'User Name', 'User Email', 'Admin Response', 'Created At'],
      rows
    );
    this.toast.show(`Exported ${rows.length} feedback items to CSV.`);
  }
}
