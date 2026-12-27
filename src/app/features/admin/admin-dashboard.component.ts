import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Portfolio, Post, Profile } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule, MediaUrlPipe],
  templateUrl: './admin-dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly notif = inject(NotificationService);

  readonly activeTab = signal<'posts' | 'portfolios' | 'profile' | 'security'>('posts');
  readonly posts = signal<Post[]>([]);
  readonly portfolios = signal<Portfolio[]>([]);
  readonly editingPostId = signal<string | null>(null);
  readonly editingPortfolioId = signal<string | null>(null);

  // Tetap disediakan agar @if (notice()) di admin-dashboard.component.html tidak error
  readonly notice = signal('');

  postForm: Post = this.emptyPost();
  pfForm: Portfolio = this.emptyPortfolio();
  profileForm: Profile = this.emptyProfile();
  techStackInput = '';
  profileTechInput = '';

  // State tab Keamanan / Ganti Password (sesuai admin-dashboard.component.html)
  pwForm = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };
  readonly pwError = signal('');
  readonly pwSubmitting = signal(false);

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.api.getAdminPosts().subscribe({
      next: (res) => this.posts.set(res.data ?? [])
    });
    this.api.getAdminPortfolios().subscribe({
      next: (res) => this.portfolios.set(res.data ?? [])
    });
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
    this.notif.clear();
    const id = this.editingPostId();
    const req = id
      ? this.api.updatePost(id, this.postForm)
      : this.api.createPost(this.postForm);

    req.subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menyimpan artikel.');
          return;
        }
        this.notif.showSuccess(
          res.message || (id ? 'Artikel berhasil diperbarui.' : 'Artikel berhasil ditambahkan.'),
          res.code
        );
        this.resetPostForm();
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menyimpan artikel.')
    });
  }

  editPost(p: Post): void {
    this.editingPostId.set(p.id ?? null);
    this.postForm = { ...p };
  }

  deletePost(id: string): void {
    if (!confirm('Hapus artikel ini?')) return;
    this.notif.clear();
    this.api.deletePost(id).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menghapus artikel.');
          return;
        }
        this.notif.showSuccess(res.message || 'Artikel berhasil dihapus.', res.code);
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menghapus artikel.')
    });
  }

  onUploadPostCover(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.notif.clear();
    this.api.uploadMedia(file, 'image').subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal mengunggah cover artikel.');
          return;
        }
        this.postForm.cover_media_id = res.data.id;
        this.notif.showSuccess(res.message || 'Cover artikel berhasil diunggah.', res.code);
      },
      error: (err) => this.notif.showError(err, 'Gagal mengunggah cover artikel.')
    });
  }

  resetPostForm(): void {
    this.editingPostId.set(null);
    this.postForm = this.emptyPost();
  }

  // --- Portfolio CRUD ---
  savePortfolio(): void {
    this.notif.clear();
    this.pfForm.tech_stack = this.techStackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const id = this.editingPortfolioId();
    const req = id
      ? this.api.updatePortfolio(id, this.pfForm)
      : this.api.createPortfolio(this.pfForm);

    req.subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menyimpan portofolio.');
          return;
        }
        this.notif.showSuccess(
          res.message || (id ? 'Portofolio berhasil diperbarui.' : 'Portofolio berhasil ditambahkan.'),
          res.code
        );
        this.resetPortfolioForm();
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menyimpan portofolio.')
    });
  }

  editPortfolio(p: Portfolio): void {
    this.editingPortfolioId.set(p.id ?? null);
    this.pfForm = { ...p };
    this.techStackInput = (p.tech_stack ?? []).join(', ');
  }

  deletePortfolio(id: string): void {
    if (!confirm('Hapus portofolio ini?')) return;
    this.notif.clear();
    this.api.deletePortfolio(id).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menghapus portofolio.');
          return;
        }
        this.notif.showSuccess(res.message || 'Portofolio berhasil dihapus.', res.code);
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menghapus portofolio.')
    });
  }

  onUploadPortfolioFile(event: Event, fileType: 'image' | 'document_pdf'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.notif.clear();
    this.api.uploadMedia(file, fileType).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, `Gagal mengunggah file ${fileType}.`);
          return;
        }
        if (fileType === 'image') {
          this.pfForm.cover_media_id = res.data.id;
        } else {
          this.pfForm.pdf_media_id = res.data.id;
        }
        this.notif.showSuccess(res.message || `File ${fileType} berhasil diunggah.`, res.code);
      },
      error: (err) => this.notif.showError(err, `Gagal mengunggah file ${fileType}.`)
    });
  }

  resetPortfolioForm(): void {
    this.editingPortfolioId.set(null);
    this.pfForm = this.emptyPortfolio();
    this.techStackInput = '';
  }

  // --- Profile ---
  saveProfile(): void {
    this.notif.clear();
    this.profileForm.tech_stack = this.profileTechInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    this.api.updateProfile(this.profileForm).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menyimpan perubahan profile.');
          return;
        }
        this.notif.showSuccess(res.message || 'Profile berhasil diperbarui.', res.code);
      },
      error: (err) => this.notif.showError(err, 'Gagal menyimpan perubahan profile.')
    });
  }

  onUploadProfilePdf(event: Event, target: 'cv' | 'portfolio'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.notif.clear();
    this.api.uploadMedia(file, 'document_pdf').subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, `Gagal mengunggah file PDF ${target}.`);
          return;
        }
        if (target === 'cv') {
          this.profileForm.cv_pdf_media_id = res.data.id;
        } else {
          this.profileForm.portfolio_pdf_media_id = res.data.id;
        }
        this.notif.showSuccess(res.message || `File PDF ${target} berhasil diunggah.`, res.code);
      },
      error: (err) => this.notif.showError(err, `Gagal mengunggah file PDF ${target}.`)
    });
  }

  // --- Security / Change Password ---
  changePassword(): void {
    this.pwError.set('');
    this.notif.clear();

    if (this.pwForm.newPassword.length < 8) {
      this.pwError.set('Password baru minimal 8 karakter.');
      return;
    }

    if (this.pwForm.newPassword !== this.pwForm.confirmPassword) {
      this.pwError.set('Konfirmasi password baru tidak cocok.');
      return;
    }

    this.pwSubmitting.set(true);
    this.auth.changePassword(this.pwForm.oldPassword, this.pwForm.newPassword).subscribe({
      next: (res) => {
        this.pwSubmitting.set(false);
        if (res.code && res.code >= 400) {
          this.pwError.set(res.message || 'Gagal memperbarui password.');
          this.notif.showError({ error: res }, 'Gagal memperbarui password.');
          return;
        }
        this.notif.showSuccess(res.message || 'Password berhasil diperbarui.', res.code);
        this.pwForm = {
          oldPassword: '',
          newPassword: '',
          confirmPassword: ''
        };
      },
      error: (err) => {
        this.pwSubmitting.set(false);
        const msg =
          err?.error?.message ||
          err?.error?.error ||
          err?.message ||
          'Gagal memperbarui password.';
        this.pwError.set(msg);
        this.notif.showError(err, 'Gagal memperbarui password.');
      }
    });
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

  private emptyProfile(): Profile {
    return {
      id: '',
      full_name: '',
      headline: '',
      location: '',
      email: '',
      phone: '',
      linkedin_url: '',
      summary: '',
      tech_stack: [],
      architecture_summary: '',
      updated_at: ''
    };
  }
}