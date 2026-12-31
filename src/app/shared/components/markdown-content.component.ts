import { Component, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiService } from '../../core/services/api.service';
import {
  InlineToken,
  ParsedBlock,
  parseMarkdownBlocks
} from '../utils/markdown.util';

interface RenderedBlock extends ParsedBlock {
  safeEmbedUrl?: SafeResourceUrl;
}

@Component({
  selector: 'app-markdown-content',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './markdown-content.component.html',
})
export class MarkdownContentComponent {
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input<string>('');
  readonly copiedIndex = signal<number | null>(null);

  readonly blocks = computed<RenderedBlock[]>(() => {
    const parsed = parseMarkdownBlocks(this.content(), (id) => this.api.mediaUrl(id));
    return parsed.map((b) => {
      if (b.type === 'video' && b.embedUrl) {
        return {
          ...b,
          safeEmbedUrl: this.sanitizer.bypassSecurityTrustResourceUrl(b.embedUrl)
        };
      }
      return b;
    });
  });

  copyCode(code: string, idx: number): void {
    navigator.clipboard?.writeText(code).then(() => {
      this.copiedIndex.set(idx);
      setTimeout(() => {
        if (this.copiedIndex() === idx) {
          this.copiedIndex.set(null);
        }
      }, 2000);
    });
  }
}