import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthTokenResponse, AuthUser } from '../models/api.models';

const ACCESS_TOKEN_KEY = 'raqimetry_access_token';
const USER_KEY = 'raqimetry_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = `${environment.apiUrl}`;
  private readonly baseUrlAuth = `${this.baseUrl}/auth`;

  readonly currentUser = signal<AuthUser | null>(this.loadStoredUser());
  readonly payloadKey = signal<string | null>(null);

  constructor(private readonly http: HttpClient) {}

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  get currentPayloadKey(): string | null {
    return this.payloadKey();
  }

  get isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  login(identifier: string, password: string): Observable<ApiResponse<AuthTokenResponse>> {
    return this.http
      .post<ApiResponse<AuthTokenResponse>>(
        `${this.baseUrlAuth}/login`,
        { identifier, password },
        { withCredentials: true }
      )
      .pipe(tap((res) => this.storeSession(res.data)));
  }

  refresh(): Observable<ApiResponse<AuthTokenResponse>> {
    return this.http
      .post<ApiResponse<AuthTokenResponse>>(
        `${this.baseUrlAuth}/refresh`,
        {},
        { withCredentials: true }
      )
      .pipe(tap((res) => this.storeSession(res.data)));
  }

  me(): Observable<ApiResponse<AuthUser>> {
    return this.http.get<ApiResponse<AuthUser>>(`${this.baseUrlAuth}/me`).pipe(
      tap((res) => {
        localStorage.setItem(USER_KEY, JSON.stringify(res.data));
        this.currentUser.set(res.data);
      })
    );
  }

  logout(): void {
    this.http
      .post(`${this.baseUrlAuth}/logout`, {}, { withCredentials: true })
      .subscribe({ error: () => {} });
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.payloadKey.set(null);
    this.currentUser.set(null);
  }

  private storeSession(data: AuthTokenResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    this.payloadKey.set(data.payload_key ?? null);
    this.currentUser.set(data.user);
  }

  private loadStoredUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  changePassword(
    oldPassword: string,
    newPassword: string
  ): Observable<ApiResponse<{ success: boolean; message: string }>> {
    return this.http.put<ApiResponse<{ success: boolean; message: string }>>(
      `${this.baseUrl}/admin/password`,
      { old_password: oldPassword, new_password: newPassword }
    );
  }
}