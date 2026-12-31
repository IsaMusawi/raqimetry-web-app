import { Component, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiService } from '../../core/services/api.service';
import { ParsedBlock, parseMarkdownBlocks } from '../utils/markdown.util';

interface RenderedBlock extends ParsedBlock {
  safeEmbedUrl?: SafeResourceUrl;
}

@Component({
  selector: 'app-markdown-viewer',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './markdown-viewer.component.html',
})
export class MarkdownViewerComponent implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input<string | null | undefined>('');
  readonly copiedBlockIndex = signal<number | null>(null);
  private copyTimer?: ReturnType<typeof setTimeout>;

  readonly blocks = computed<RenderedBlock[]>(() => {
    const parsed = parseMarkdownBlocks(this.content() ?? '', (id) => this.api.mediaUrl(id));
    return parsed.map((block) => {
      if (block.type === 'video' && block.embedUrl && this.isTrustedEmbedUrl(block.embedUrl)) {
        return {
          ...block,
          safeEmbedUrl: this.sanitizer.bypassSecurityTrustResourceUrl(block.embedUrl)
        };
      }
      return block;
    });
  });

  isExternalHref(href?: string): boolean {
    return !!href && (href.startsWith('http://') || href.startsWith('https://'));
  }

  copyCode(code: string, index: number): void {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(code)
      .then(() => {
        this.copiedBlockIndex.set(index);
        if (this.copyTimer) clearTimeout(this.copyTimer);
        this.copyTimer = setTimeout(() => this.copiedBlockIndex.set(null), 1800);
      })
      .catch(() => {});
  }

  ngOnDestroy(): void {
    if (this.copyTimer) clearTimeout(this.copyTimer);
  }

  private isTrustedEmbedUrl(url: string): boolean {
    return (
      url.startsWith('https://www.youtube-nocookie.com/embed/') ||
      url.startsWith('https://player.vimeo.com/video/')
    );
  }
}