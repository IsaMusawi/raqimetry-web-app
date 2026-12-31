import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category, Portfolio, Post, Profile, Tag } from '../../core/models/api.models';
import { MediaUrlPipe } from '../../shared/pipes/media-url.pipe';
import { MarkdownViewerComponent } from '../../shared/components/markdown-viewer.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink, MediaUrlPipe, MarkdownViewerComponent],
  templateUrl: './admin-dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly notif = inject(NotificationService);

  @ViewChild('contentEditor') private contentEditor?: ElementRef<HTMLTextAreaElement>;

  readonly activeTab = signal<'posts' | 'taxonomy' | 'portfolios' | 'profile' | 'security'>('posts');
  readonly posts = signal<Post[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly tags = signal<Tag[]>([]);
  readonly portfolios = signal<Portfolio[]>([]);

  readonly editingPostId = signal<string | null>(null);
  readonly editingCategoryId = signal<string | null>(null);
  readonly editingTagId = signal<string | null>(null);
  readonly editingPortfolioId = signal<string | null>(null);

  // Tetap disediakan agar @if (notice()) di admin-dashboard.component.html tidak error
  readonly notice = signal('');

  // State Blog Editor (Markdown + Live Preview + Media + Video Embed)
  readonly editorMode = signal<'write' | 'split' | 'preview'>('split');
  readonly selectedTagIds = signal<string[]>([]);
  readonly uploadingCover = signal(false);
  readonly uploadingInlineImage = signal(false);
  readonly showVideoInsert = signal(false);
  readonly videoError = signal('');
  postCategorySelect = '';
  videoUrlInput = '';
  videoCaptionInput = '';
  private postSlugManual = false;

  // State Master Kategori & Tag
  categoryForm = { name: '', slug: '', description: '' };
  tagForm = { name: '', slug: '' };
  private categorySlugManual = false;
  private tagSlugManual = false;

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
    this.api.getAdminPosts().subscribe({ next: (res) => this.posts.set(res.data ?? []) });
    this.api.getAdminCategories().subscribe({ next: (res) => this.categories.set(res.data ?? []) });
    this.api.getAdminTags().subscribe({ next: (res) => this.tags.set(res.data ?? []) });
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

  // --- Slug & Reading Time Helpers ---
  private slugify(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onPostTitleChange(title: string): void {
    if (!this.postSlugManual) {
      this.postForm.slug = this.slugify(title);
    }
  }

  onPostSlugChange(): void {
    this.postSlugManual = this.postForm.slug.trim().length > 0;
  }

  regeneratePostSlug(): void {
    this.postSlugManual = false;
    this.postForm.slug = this.slugify(this.postForm.title);
  }

  getWordCount(content: string): number {
    const cleaned = (content || '')
      .replace(/@\[video\]\([^)]*\)/g, ' ')
      .replace(/```[\s\S]*?```/g, (block) => block.replace(/```/g, ' '))
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_`~-]/g, ' ')
      .trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  getReadingMinutes(content: string): number {
    const words = this.getWordCount(content);
    if (words === 0) return 0;
    return Math.max(1, Math.ceil(words / 200));
  }

  getCategoryName(categoryId?: string | null): string {
    if (!categoryId) return '—';
    return this.categories().find((c) => c.id === categoryId)?.name ?? '—';
  }

  // --- Tag Selection pada Form Post ---
  isTagSelected(tagId: string): boolean {
    return this.selectedTagIds().includes(tagId);
  }

  toggleTag(tagId: string): void {
    const current = this.selectedTagIds();
    if (current.includes(tagId)) {
      this.selectedTagIds.set(current.filter((id) => id !== tagId));
    } else {
      this.selectedTagIds.set([...current, tagId]);
    }
  }

  // --- Markdown Toolbar & Sisip Media/Video ---
  wrapSelection(prefix: string, suffix: string, placeholder: string): void {
    this.applyEditorEdit((text, start, end) => {
      const selected = text.slice(start, end) || placeholder;
      const inserted = `${prefix}${selected}${suffix}`;
      return {
        nextText: text.slice(0, start) + inserted + text.slice(end),
        cursorStart: start + prefix.length,
        cursorEnd: start + prefix.length + selected.length
      };
    });
  }

  prefixLines(prefix: string, placeholder: string): void {
    this.applyEditorEdit((text, start, end) => {
      const selected = text.slice(start, end) || placeholder;
      const prefixed = selected
        .split('\n')
        .map((line) => (line.trim() ? `${prefix}${line}` : line))
        .join('\n');
      const needsNewlineBefore = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
      const inserted = `${needsNewlineBefore}${prefixed}`;
      return {
        nextText: text.slice(0, start) + inserted + text.slice(end),
        cursorStart: start + inserted.length,
        cursorEnd: start + inserted.length
      };
    });
  }

  insertCodeBlock(): void {
    this.applyEditorEdit((text, start, end) => {
      const selected = text.slice(start, end) || '// tulis kode di sini';
      const lead = start > 0 && text[start - 1] !== '\n' ? '\n\n' : '';
      const prefix = `${lead}\`\`\`go\n`;
      const suffix = '\n```\n';
      const inserted = `${prefix}${selected}${suffix}`;
      return {
        nextText: text.slice(0, start) + inserted + text.slice(end),
        cursorStart: start + prefix.length,
        cursorEnd: start + prefix.length + selected.length
      };
    });
  }

  insertLink(): void {
    this.applyEditorEdit((text, start, end) => {
      const selected = text.slice(start, end) || 'teks link';
      const inserted = `[${selected}](https://)`;
      const urlStart = start + selected.length + 3;
      return {
        nextText: text.slice(0, start) + inserted + text.slice(end),
        cursorStart: urlStart,
        cursorEnd: urlStart + 'https://'.length
      };
    });
  }

  insertHorizontalRule(): void {
    this.insertBlock('\n---\n');
  }

  private insertBlock(block: string): void {
    this.applyEditorEdit((text, start, end) => {
      const lead = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
      const trail = end < text.length && text[end] !== '\n' ? '\n' : '';
      const inserted = `${lead}${block}${trail}`;
      const pos = start + inserted.length;
      return {
        nextText: text.slice(0, start) + inserted + text.slice(end),
        cursorStart: pos,
        cursorEnd: pos
      };
    });
  }

  private applyEditorEdit(
    transform: (
      text: string,
      start: number,
      end: number
    ) => { nextText: string; cursorStart: number; cursorEnd: number }
  ): void {
    const el = this.contentEditor?.nativeElement;
    const text = this.postForm.content ?? '';
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;

    const result = transform(text, start, end);
    this.postForm.content = result.nextText;

    if (el) {
      queueMicrotask(() => {
        el.focus();
        el.setSelectionRange(result.cursorStart, result.cursorEnd);
      });
    }
  }

  onUploadInlineImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.notif.clear();
    this.uploadingInlineImage.set(true);

    this.api.uploadMedia(file, 'image').subscribe({
      next: (res) => {
        this.uploadingInlineImage.set(false);
        input.value = '';
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal mengunggah gambar inline.');
          return;
        }
        const url = this.api.mediaUrl(res.data.id);
        const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'gambar';
        this.insertBlock(`\n![${alt}](${url})\n`);
        this.notif.showSuccess(res.message || 'Gambar berhasil disisipkan ke artikel.', res.code);
      },
      error: (err) => {
        this.uploadingInlineImage.set(false);
        input.value = '';
        this.notif.showError(err, 'Gagal mengunggah gambar inline.');
      }
    });
  }

  toggleVideoInsert(): void {
    this.videoError.set('');
    this.showVideoInsert.update((v) => !v);
  }

  insertVideoEmbed(): void {
    this.videoError.set('');
    const rawUrl = this.videoUrlInput.trim();
    if (!rawUrl) {
      this.videoError.set('Masukkan URL video YouTube atau Vimeo terlebih dahulu.');
      return;
    }

    if (!this.isAllowedVideoUrl(rawUrl)) {
      this.videoError.set(
        'URL tidak didukung. Gunakan tautan YouTube (youtube.com / youtu.be) atau Vimeo (vimeo.com).'
      );
      return;
    }

    const caption = this.videoCaptionInput.trim();
    this.insertBlock(this.formatVideoMarkdown(rawUrl, caption));

    this.videoUrlInput = '';
    this.videoCaptionInput = '';
    this.showVideoInsert.set(false);
    this.notif.showSuccess('Video embed berhasil disisipkan ke artikel.');
  }

  // Sesuaikan baris ini jika parser di Batch 2 (markdown-viewer) memakai sintaks berbeda
  private formatVideoMarkdown(url: string, caption: string): string {
    const captionLine = caption ? `\n*${caption}*\n` : '\n';
    return `\n@[video](${url})${captionLine}`;
  }

  private isAllowedVideoUrl(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return false;
      }
      const host = parsed.hostname.toLowerCase();

      if (host === 'youtu.be') {
        return parsed.pathname.replace(/^\/+/, '').length >= 6;
      }

      if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
        if (parsed.pathname === '/watch') {
          return !!parsed.searchParams.get('v');
        }
        return /^\/(embed|shorts|live)\/[a-zA-Z0-9_-]+/.test(parsed.pathname);
      }

      if (host === 'vimeo.com' || host === 'www.vimeo.com') {
        return /^\/\d+/.test(parsed.pathname);
      }

      if (host === 'player.vimeo.com') {
        return /^\/video\/\d+/.test(parsed.pathname);
      }

      return false;
    } catch {
      return false;
    }
  }

  // --- Post CRUD ---
  savePost(): void {
    this.notif.clear();
    const id = this.editingPostId();
    const payload: Post = {
      ...this.postForm,
      title: this.postForm.title.trim(),
      slug: (this.postForm.slug.trim() || this.slugify(this.postForm.title)),
      excerpt: this.postForm.excerpt.trim(),
      category_id: this.postCategorySelect ? this.postCategorySelect : null,
      tag_ids: this.selectedTagIds()
    };

    const req = id
      ? this.api.updatePost(id, payload)
      : this.api.createPost(payload);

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
    this.postForm = {
      ...p,
      category_id: p.category_id ?? null,
      tags: p.tags ? [...p.tags] : []
    };
    this.postCategorySelect = p.category_id ?? '';
    const existingTagIds = p.tag_ids
      ? [...p.tag_ids]
      : (p.tags ?? []).map((t) => t.id);
    this.selectedTagIds.set(existingTagIds);
    this.postSlugManual = true;
    this.showVideoInsert.set(false);
    this.videoError.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        if (this.editingPostId() === id) {
          this.resetPostForm();
        }
        this.notif.showSuccess(res.message || 'Artikel berhasil dihapus.', res.code);
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menghapus artikel.')
    });
  }

  onUploadPostCover(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.notif.clear();
    this.uploadingCover.set(true);
    this.api.uploadMedia(file, 'image').subscribe({
      next: (res) => {
        this.uploadingCover.set(false);
        input.value = '';
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal mengunggah cover artikel.');
          return;
        }
        this.postForm.cover_media_id = res.data.id;
        this.notif.showSuccess(res.message || 'Cover artikel berhasil diunggah.', res.code);
      },
      error: (err) => {
        this.uploadingCover.set(false);
        input.value = '';
        this.notif.showError(err, 'Gagal mengunggah cover artikel.');
      }
    });
  }

  removePostCover(): void {
    this.postForm.cover_media_id = null;
  }

  resetPostForm(): void {
    this.editingPostId.set(null);
    this.postForm = this.emptyPost();
    this.postCategorySelect = '';
    this.selectedTagIds.set([]);
    this.postSlugManual = false;
    this.showVideoInsert.set(false);
    this.videoUrlInput = '';
    this.videoCaptionInput = '';
    this.videoError.set('');
  }

  // --- Category CRUD ---
  onCategoryNameChange(name: string): void {
    if (!this.categorySlugManual) {
      this.categoryForm.slug = this.slugify(name);
    }
  }

  onCategorySlugChange(): void {
    this.categorySlugManual = this.categoryForm.slug.trim().length > 0;
  }

  saveCategory(): void {
    this.notif.clear();
    const name = this.categoryForm.name.trim();
    const slug = this.categoryForm.slug.trim() || this.slugify(name);
    if (!name || !slug) {
      this.notif.showError({ error: { message: 'Nama dan slug kategori wajib diisi.' } }, 'Validasi gagal.');
      return;
    }

    const payload = {
      name,
      slug,
      description: this.categoryForm.description.trim()
    };

    const id = this.editingCategoryId();
    const req = id
      ? this.api.updateCategory(id, payload)
      : this.api.createCategory(payload);

    req.subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menyimpan kategori.');
          return;
        }
        this.notif.showSuccess(
          res.message || (id ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil ditambahkan.'),
          res.code
        );
        this.resetCategoryForm();
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menyimpan kategori.')
    });
  }

  editCategory(cat: Category): void {
    this.editingCategoryId.set(cat.id);
    this.categoryForm = {
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? ''
    };
    this.categorySlugManual = true;
  }

  deleteCategory(id: string): void {
    if (!confirm('Hapus kategori ini? Artikel terkait akan menjadi tanpa kategori.')) return;
    this.notif.clear();
    this.api.deleteCategory(id).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menghapus kategori.');
          return;
        }
        if (this.editingCategoryId() === id) {
          this.resetCategoryForm();
        }
        if (this.postCategorySelect === id) {
          this.postCategorySelect = '';
        }
        this.notif.showSuccess(res.message || 'Kategori berhasil dihapus.', res.code);
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menghapus kategori.')
    });
  }

  resetCategoryForm(): void {
    this.editingCategoryId.set(null);
    this.categoryForm = { name: '', slug: '', description: '' };
    this.categorySlugManual = false;
  }

  // --- Tag CRUD ---
  onTagNameChange(name: string): void {
    if (!this.tagSlugManual) {
      this.tagForm.slug = this.slugify(name);
    }
  }

  onTagSlugChange(): void {
    this.tagSlugManual = this.tagForm.slug.trim().length > 0;
  }

  saveTag(): void {
    this.notif.clear();
    const name = this.tagForm.name.trim();
    const slug = this.tagForm.slug.trim() || this.slugify(name);
    if (!name || !slug) {
      this.notif.showError({ error: { message: 'Nama dan slug tag wajib diisi.' } }, 'Validasi gagal.');
      return;
    }

    const payload = { name, slug };
    const id = this.editingTagId();
    const req = id
      ? this.api.updateTag(id, payload)
      : this.api.createTag(payload);

    req.subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menyimpan tag.');
          return;
        }
        this.notif.showSuccess(
          res.message || (id ? 'Tag berhasil diperbarui.' : 'Tag berhasil ditambahkan.'),
          res.code
        );
        this.resetTagForm();
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menyimpan tag.')
    });
  }

  editTag(tag: Tag): void {
    this.editingTagId.set(tag.id);
    this.tagForm = { name: tag.name, slug: tag.slug };
    this.tagSlugManual = true;
  }

  deleteTag(id: string): void {
    if (!confirm('Hapus tag ini?')) return;
    this.notif.clear();
    this.api.deleteTag(id).subscribe({
      next: (res) => {
        if (res.code && res.code >= 400) {
          this.notif.showError({ error: res }, 'Gagal menghapus tag.');
          return;
        }
        if (this.editingTagId() === id) {
          this.resetTagForm();
        }
        this.selectedTagIds.set(this.selectedTagIds().filter((tid) => tid !== id));
        this.notif.showSuccess(res.message || 'Tag berhasil dihapus.', res.code);
        this.loadAll();
      },
      error: (err) => this.notif.showError(err, 'Gagal menghapus tag.')
    });
  }

  resetTagForm(): void {
    this.editingTagId.set(null);
    this.tagForm = { name: '', slug: '' };
    this.tagSlugManual = false;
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
        if (this.editingPortfolioId() === id) {
          this.resetPortfolioForm();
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
    return {
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      cover_media_id: null,
      category_id: null,
      status: 'draft',
      tag_ids: []
    };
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