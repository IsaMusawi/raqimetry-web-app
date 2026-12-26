import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  Category,
  MediaFile,
  Portfolio,
  Post,
  Profile,
  Tag
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  mediaUrl(mediaId?: string | null): string {
    return mediaId ? `${this.apiUrl}/media/${mediaId}` : '';
  }

  // --- Public ---
  getProfile(): Observable<ApiResponse<Profile>> {
    return this.http.get<ApiResponse<Profile>>(`${this.apiUrl}/profile`);
  }

  getCategories(): Observable<ApiResponse<Category[]>> {
    return this.http.get<ApiResponse<Category[]>>(`${this.apiUrl}/categories`);
  }

  getTags(): Observable<ApiResponse<Tag[]>> {
    return this.http.get<ApiResponse<Tag[]>>(`${this.apiUrl}/tags`);
  }

  getPublicPosts(): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(`${this.apiUrl}/posts`);
  }

  getPostBySlug(slug: string): Observable<ApiResponse<Post>> {
    return this.http.get<ApiResponse<Post>>(`${this.apiUrl}/posts/${slug}`);
  }

  getPublicPortfolios(): Observable<ApiResponse<Portfolio[]>> {
    return this.http.get<ApiResponse<Portfolio[]>>(`${this.apiUrl}/portfolios`);
  }

  getPortfolioById(id: string): Observable<ApiResponse<Portfolio>> {
    return this.http.get<ApiResponse<Portfolio>>(`${this.apiUrl}/portfolios/${id}`);
  }

  // --- Admin Posts ---
  getAdminPosts(): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(`${this.apiUrl}/admin/posts`);
  }

  createPost(post: Post): Observable<ApiResponse<Post>> {
    return this.http.post<ApiResponse<Post>>(`${this.apiUrl}/admin/posts`, post);
  }

  updatePost(id: string, post: Post): Observable<ApiResponse<Post>> {
    return this.http.put<ApiResponse<Post>>(`${this.apiUrl}/admin/posts/${id}`, post);
  }

  deletePost(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/admin/posts/${id}`);
  }

  // --- Admin Portfolios ---
  getAdminPortfolios(): Observable<ApiResponse<Portfolio[]>> {
    return this.http.get<ApiResponse<Portfolio[]>>(`${this.apiUrl}/admin/portfolios`);
  }

  createPortfolio(p: Portfolio): Observable<ApiResponse<Portfolio>> {
    return this.http.post<ApiResponse<Portfolio>>(`${this.apiUrl}/admin/portfolios`, p);
  }

  updatePortfolio(id: string, p: Portfolio): Observable<ApiResponse<Portfolio>> {
    return this.http.put<ApiResponse<Portfolio>>(`${this.apiUrl}/admin/portfolios/${id}`, p);
  }

  deletePortfolio(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/admin/portfolios/${id}`);
  }

  // --- Admin Media ---
  uploadMedia(file: File, fileType: 'image' | 'document_pdf'): Observable<ApiResponse<MediaFile>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('file_type', fileType);
    return this.http.post<ApiResponse<MediaFile>>(`${this.apiUrl}/admin/media/upload`, formData);
  }

  deleteMedia(id: string): Observable<ApiResponse<{ success: boolean; message: string }>> {
    return this.http.delete<ApiResponse<{ success: boolean; message: string }>>(
      `${this.apiUrl}/admin/media/${id}`
    );
  }

  updateProfile(profile: Profile): Observable<ApiResponse<Profile>> {
    return this.http.put<ApiResponse<Profile>>(`${this.apiUrl}/admin/profile`, profile);
  }
}