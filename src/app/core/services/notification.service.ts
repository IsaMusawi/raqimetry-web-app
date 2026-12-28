import { Injectable, signal } from '@angular/core';
import { AlertMessage } from '../../shared/model/app-model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notice = signal<AlertMessage | null>(null);
  private noticeTimer?: ReturnType<typeof setTimeout>;

  showSuccess(message: string, code?: number): void {
    const text = code ? `[${code}] ${message}` : message;
    this.notice.set({ type: 'success', text });
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(null), 5000);
  }

  showError(err: any, fallback = 'Terjadi kesalahan saat menyimpan data.'): void {
    clearTimeout(this.noticeTimer);
    const code = err?.error?.code ?? err?.status;
    const msg =
      err?.error?.message ||
      err?.error?.error ||
      err?.message ||
      fallback;
    const text = code ? `[${code}] ${msg}` : msg;
    this.notice.set({ type: 'error', text });
  }

  clear(): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(null);
  }
}