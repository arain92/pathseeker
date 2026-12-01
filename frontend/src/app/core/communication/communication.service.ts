import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { ApiResponse } from '../auth/auth.models';
import { Feedback, Notice, Paginator } from './communication.models';

@Injectable({ providedIn: 'root' })
export class CommunicationService {
  private readonly http = inject(HttpClient);
  private readonly api = '/api';

  readonly unreadCount = signal<number>(0);

  feedback(): Observable<Feedback[]> {
    return this.http.get<ApiResponse<Paginator<Feedback>>>(`${this.api}/feedback`).pipe(map((r) => r.data.data));
  }

  submit(input: { type: string; category: string; subject: string; message: string }): Observable<Feedback> {
    return this.http.post<ApiResponse<Feedback>>(`${this.api}/feedback`, input).pipe(map((r) => r.data));
  }

  notifications(): Observable<{ items: Notice[]; unread: number }> {
    return this.http
      .get<ApiResponse<Paginator<Notice>> & { meta: { unread_count: number } }>(`${this.api}/notifications`)
      .pipe(
        map((r) => ({ items: r.data.data, unread: r.meta.unread_count })),
        tap((res) => this.unreadCount.set(res.unread))
      );
  }

  refreshUnreadCount(): void {
    this.notifications().subscribe({ error: () => undefined });
  }

  read(id: string): Observable<Notice> {
    return this.http.patch<ApiResponse<Notice>>(`${this.api}/notifications/${id}/read`, {}).pipe(
      map((r) => r.data),
      tap(() => this.unreadCount.update((c) => Math.max(0, c - 1)))
    );
  }

  readAll(): Observable<void> {
    return this.http.patch<ApiResponse<null>>(`${this.api}/notifications/read-all`, {}).pipe(
      map(() => undefined),
      tap(() => this.unreadCount.set(0))
    );
  }

  adminFeedbackAnalytics(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.api}/admin/feedback/analytics`).pipe(map((r) => r.data));
  }

  adminFeedback(status = ''): Observable<Feedback[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http
      .get<ApiResponse<Paginator<Feedback>>>(`${this.api}/admin/feedback`, { params })
      .pipe(map((r) => r.data.data));
  }

  respond(id: number, input: { status: string; priority: string; admin_response: string | null }): Observable<Feedback> {
    return this.http
      .patch<ApiResponse<Feedback>>(`${this.api}/admin/feedback/${id}`, input)
      .pipe(map((r) => r.data));
  }

  announce(input: { title: string; message: string; target_role: string; publish: boolean }): Observable<unknown> {
    return this.http.post(`${this.api}/admin/announcements`, input);
  }
}
