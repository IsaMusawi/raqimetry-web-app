import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Portfolio, Post, Profile } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule, MediaUrlPipe],
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly activeTab = signal<'posts' | 'portfolios' | 'profile'>('posts');
  readonly notice = signal('');
  readonly posts = signal<Post[]>([]);
  readonly portfolios = signal<Portfolio[]>([]);
  readonly editingPostId = signal<string | null>(null);
  readonly editingPortfolioId = signal<string | null>(null);

  postForm: Post = this.emptyPost();
  pfForm: Portfolio = this.emptyPortfolio();
  techStackInput = '';
  profileForm: Profile = {
    id: '', full_name: '', headline: '', location: '',
    email: '', phone: '', linkedin_url: '', summary: '',
    tech_stack: [], architecture_summary: '', updated_at: ''
  };
  profileTechInput = '';

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.api.getAdminPosts().subscribe({ next: (res) => this.posts.set(res.data ?? []) });
    this.api.getAdminPortfolios().subscribe({ next: (res) => this.portfolios.set(res.data ?? []) });
    this.api.getProfile().subscribe({
      next: (res) => {
        if (res.data) {
          this.profileForm = { ...res.data };
          this.profileTechInput = (res.data.tech_stack ?? []).join(', ');
        }
      }
    });
  }

  // --- Post CRUD ---
  savePost(): void {
    const id = this.editingPostId();
    const req = id ? this.api.updatePost(id, this.postForm) : this.api.createPost(this.postForm);
    req.subscribe({
      next: () => {
        this.notice.set(id ? 'Artikel berhasil diperbarui.' : 'Artikel berhasil ditambahkan.');
        this.resetPostForm();
        this.loadAll();
      }
    });
  }

  editPost(p: Post): void {
    this.editingPostId.set(p.id ?? null);
    this.postForm = { ...p };
  }

  deletePost(id: string): void {
    if (!confirm('Hapus artikel ini?')) return;
    this.api.deletePost(id).subscribe({
      next: () => {
        this.notice.set('Artikel berhasil dihapus.');
        this.loadAll();
      }
    });
  }

  onUploadPostCover(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadMedia(file, 'image').subscribe({
      next: (res) => {
        this.postForm.cover_media_id = res.data.id;
        this.notice.set('Cover artikel berhasil diunggah.');
      }
    });
  }

  resetPostForm(): void {
    this.editingPostId.set(null);
    this.postForm = this.emptyPost();
  }

  // --- Portfolio CRUD ---
  savePortfolio(): void {
    this.pfForm.tech_stack = this.techStackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const id = this.editingPortfolioId();
    const req = id
      ? this.api.updatePortfolio(id, this.pfForm)
      : this.api.createPortfolio(this.pfForm);
    req.subscribe({
      next: () => {
        this.notice.set(id ? 'Portofolio berhasil diperbarui.' : 'Portofolio berhasil ditambahkan.');
        this.resetPortfolioForm();
        this.loadAll();
      }
    });
  }

  editPortfolio(p: Portfolio): void {
    this.editingPortfolioId.set(p.id ?? null);
    this.pfForm = { ...p };
    this.techStackInput = (p.tech_stack ?? []).join(', ');
  }

  deletePortfolio(id: string): void {
    if (!confirm('Hapus portofolio ini?')) return;
    this.api.deletePortfolio(id).subscribe({
      next: () => {
        this.notice.set('Portofolio berhasil dihapus.');
        this.loadAll();
      }
    });
  }

  onUploadPortfolioFile(event: Event, fileType: 'image' | 'document_pdf'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadMedia(file, fileType).subscribe({
      next: (res) => {
        if (fileType === 'image') {
          this.pfForm.cover_media_id = res.data.id;
        } else {
          this.pfForm.pdf_media_id = res.data.id;
        }
        this.notice.set(`File ${fileType} berhasil diunggah.`);
      }
    });
  }

  resetPortfolioForm(): void {
    this.editingPortfolioId.set(null);
    this.pfForm = this.emptyPortfolio();
    this.techStackInput = '';
  }

  private emptyPost(): Post {
    return { title: '', slug: '', excerpt: '', content: '', status: 'draft' };
  }

  private emptyPortfolio(): Portfolio {
    return {
      title: '',
      slug: '',
      role: '',
      project_type: 'enterprise',
      tech_stack: [],
      repo_url: '',
      summary: '',
      sort_order: 0,
      is_published: true
    };
  }

  // Method simpan & upload PDF profile:
  saveProfile(): void {
    this.profileForm.tech_stack = this.profileTechInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    this.api.updateProfile(this.profileForm).subscribe({
      next: () => this.notice.set('Profile berhasil diperbarui.')
    });
  }

  onUploadProfilePdf(event: Event, target: 'cv' | 'portfolio'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadMedia(file, 'document_pdf').subscribe({
      next: (res) => {
        if (target === 'cv') {
          this.profileForm.cv_pdf_media_id = res.data.id;
        } else {
          this.profileForm.portfolio_pdf_media_id = res.data.id;
        }
        this.notice.set(`File PDF ${target} berhasil diunggah.`);
      }
    });
  }
}