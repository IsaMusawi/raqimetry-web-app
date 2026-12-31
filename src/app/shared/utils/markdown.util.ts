export interface InlineToken {
  type: 'text' | 'bold' | 'italic' | 'strike' | 'code' | 'link' | 'image';
  text?: string;
  code?: string;
  href?: string;
  src?: string;
  alt?: string;
  children?: InlineToken[];
}

export interface ParsedBlock {
  type: 'heading' | 'paragraph' | 'code' | 'quote' | 'list' | 'image' | 'video' | 'table' | 'hr';
  level?: 1 | 2 | 3 | 4;
  id?: string;
  tokens?: InlineToken[];
  lang?: string;
  code?: string;
  lines?: InlineToken[][];
  ordered?: boolean;
  items?: InlineToken[][];
  alt?: string;
  src?: string;
  caption?: string;
  embedUrl?: string;
  rawUrl?: string;
  provider?: 'YouTube' | 'Vimeo';
  headers?: InlineToken[][];
  rows?: InlineToken[][][];
}

export interface HeadingItem {
  id: string;
  level: number;
  text: string;
}

export interface VideoEmbedInfo {
  embedUrl: string;
  rawUrl: string;
  provider: 'YouTube' | 'Vimeo';
}

const UUID_MEDIA_RE = /^media:\/\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d+$/;

export function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveSafeMediaSrc(
  rawUrl: string,
  resolveMediaId: (id: string) => string
): string | null {
  const url = rawUrl.trim();
  const mediaMatch = url.match(UUID_MEDIA_RE);
  if (mediaMatch) {
    return resolveMediaId(mediaMatch[1]);
  }
  if (url.startsWith('/') && !url.startsWith('//')) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveSafeLinkHref(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url) return null;
  if (url.startsWith('#')) return url;
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function parseVideoEmbed(rawUrl: string): VideoEmbedInfo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);

  // YouTube
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = segments[0] ?? '';
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') ?? '';
    } else if (
      segments.length >= 2 &&
      (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
    ) {
      videoId = segments[1];
    }

    if (!YT_ID_RE.test(videoId)) return null;

    const startParam = parsed.searchParams.get('start') ?? parsed.searchParams.get('t') ?? '';
    const startMatch = startParam.match(/^(\d+)/);
    const embedUrl = startMatch
      ? `https://www.youtube-nocookie.com/embed/${videoId}?start=${startMatch[1]}`
      : `https://www.youtube-nocookie.com/embed/${videoId}`;

    return { embedUrl, rawUrl: trimmed, provider: 'YouTube' };
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    let videoId = '';
    if (host === 'player.vimeo.com' && segments[0] === 'video') {
      videoId = segments[1] ?? '';
    } else {
      videoId = segments[0] ?? '';
    }

    if (!VIMEO_ID_RE.test(videoId)) return null;

    return {
      embedUrl: `https://player.vimeo.com/video/${videoId}`,
      rawUrl: trimmed,
      provider: 'Vimeo'
    };
  }

  return null;
}

export function estimateReadingMinutes(markdown: string): number {
  const cleaned = (markdown || '')
    .replace(/```[\s\S]*?```/g, ' code ')
    .replace(/@\[video[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_`~|\-\[\]()]/g, ' ')
    .trim();
  if (!cleaned) return 1;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function countWords(markdown: string): number {
  const cleaned = (markdown || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function extractHeadings(blocks: ParsedBlock[]): HeadingItem[] {
  return blocks
    .filter((b) => b.type === 'heading' && (b.level === 2 || b.level === 3) && !!b.id)
    .map((b) => ({
      id: b.id!,
      level: b.level!,
      text: tokensToPlainText(b.tokens ?? [])
    }));
}

function tokensToPlainText(tokens: InlineToken[]): string {
  return tokens
    .map((t) => {
      if (t.type === 'text' || t.type === 'link') return t.text ?? '';
      if (t.type === 'code') return t.code ?? '';
      if (t.type === 'image') return t.alt ?? '';
      if (t.children) return tokensToPlainText(t.children);
      return '';
    })
    .join('');
}

function isWordChar(ch: string | undefined): boolean {
  return !!ch && /[A-Za-z0-9]/.test(ch);
}

export function parseInline(
  text: string,
  resolveMediaId: (id: string) => string
): InlineToken[] {
  const tokens: InlineToken[] = [];
  let buf = '';
  let i = 0;

  const flush = (): void => {
    if (buf) {
      tokens.push({ type: 'text', text: buf });
      buf = '';
    }
  };

  while (i < text.length) {
    const ch = text[i];

    // Inline code: `code`
    if (ch === '`') {
      const end = text.indexOf('`', i + 1);
      if (end !== -1) {
        flush();
        tokens.push({ type: 'code', code: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Inline image: ![alt](url)
    if (ch === '!' && text[i + 1] === '[') {
      const closeBracket = text.indexOf(']', i + 2);
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2);
        if (closeParen !== -1) {
          const alt = text.slice(i + 2, closeBracket);
          const rawSrc = text.slice(closeBracket + 2, closeParen).trim();
          const safeSrc = resolveSafeMediaSrc(rawSrc, resolveMediaId);
          if (safeSrc) {
            flush();
            tokens.push({ type: 'image', alt, src: safeSrc });
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    // Link: [label](url)
    if (ch === '[') {
      const closeBracket = text.indexOf(']', i + 1);
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2);
        if (closeParen !== -1) {
          const label = text.slice(i + 1, closeBracket);
          const rawHref = text.slice(closeBracket + 2, closeParen).trim();
          const safeHref = resolveSafeLinkHref(rawHref);
          if (safeHref) {
            flush();
            tokens.push({ type: 'link', text: label || safeHref, href: safeHref });
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    // Bold: **text** or __text__
    if ((ch === '*' && text[i + 1] === '*') || (ch === '_' && text[i + 1] === '_')) {
      const marker = ch + ch;
      const end = text.indexOf(marker, i + 2);
      if (end > i + 2) {
        flush();
        tokens.push({
          type: 'bold',
          children: parseInline(text.slice(i + 2, end), resolveMediaId)
        });
        i = end + 2;
        continue;
      }
    }

    // Strikethrough: ~~text~~
    if (ch === '~' && text[i + 1] === '~') {
      const end = text.indexOf('~~', i + 2);
      if (end > i + 2) {
        flush();
        tokens.push({
          type: 'strike',
          children: parseInline(text.slice(i + 2, end), resolveMediaId)
        });
        i = end + 2;
        continue;
      }
    }

    // Italic: *text* atau _text_ (underscore hanya di batas kata agar snake_case aman)
    if (ch === '*' || (ch === '_' && !isWordChar(text[i - 1]))) {
      const end = text.indexOf(ch, i + 1);
      if (end > i + 1 && text[i + 1] !== ' ' && text[end - 1] !== ' ') {
        const validClose = ch === '*' || !isWordChar(text[end + 1]);
        if (validClose) {
          flush();
          tokens.push({
            type: 'italic',
            children: parseInline(text.slice(i + 1, end), resolveMediaId)
          });
          i = end + 1;
          continue;
        }
      }
    }

    buf += ch;
    i++;
  }

  flush();
  return tokens;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function startsSpecialBlock(lines: string[], idx: number): boolean {
  const line = lines[idx];
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^(`{3,}|~{3,})/.test(trimmed)) return true;
  if (/^#{1,4}\s+/.test(trimmed)) return true;
  if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed.replace(/\s+/g, ''))) return true;
  if (/^>\s?/.test(line)) return true;
  if (/^[-*+]\s+/.test(trimmed)) return true;
  if (/^\d+\.\s+/.test(trimmed)) return true;
  if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) return true;
  if (/^@\[video(?:\|[^\]]*)?\]\([^)]+\)$/.test(trimmed)) return true;
  if (/^https?:\/\/\S+$/.test(trimmed) && parseVideoEmbed(trimmed) !== null) return true;
  if (
    trimmed.includes('|') &&
    idx + 1 < lines.length &&
    isTableSeparator(lines[idx + 1])
  ) {
    return true;
  }
  return false;
}

export function parseMarkdownBlocks(
  markdown: string,
  resolveMediaId: (id: string) => string
): ParsedBlock[] {
  const normalized = (markdown || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  const blocks: ParsedBlock[] = [];
  const usedHeadingIds = new Map<string, number>();

  const uniqueHeadingId = (text: string): string => {
    const base = slugifyText(text) || 'section';
    const count = usedHeadingIds.get(base) ?? 0;
    usedHeadingIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code block
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})\s*([A-Za-z0-9_+#.-]*)\s*$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // 2. Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed.replace(/\s+/g, ''))) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. Heading (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const content = headingMatch[2].trim();
      const tokens = parseInline(content, resolveMediaId);
      const id = uniqueHeadingId(tokensToPlainText(tokens));
      blocks.push({ type: 'heading', level, id, tokens });
      i++;
      continue;
    }

    // 4. Video directive: @[video](url) atau @[video|Caption](url)
    const videoMatch = trimmed.match(/^@\[video(?:\|([^\]]*))?\]\(([^)]+)\)$/);
    if (videoMatch) {
      const caption = (videoMatch[1] ?? '').trim();
      const embed = parseVideoEmbed(videoMatch[2]);
      if (embed) {
        blocks.push({
          type: 'video',
          embedUrl: embed.embedUrl,
          rawUrl: embed.rawUrl,
          provider: embed.provider,
          caption: caption || undefined
        });
      } else {
        blocks.push({
          type: 'paragraph',
          tokens: parseInline(trimmed, resolveMediaId)
        });
      }
      i++;
      continue;
    }

    // 5. Bare YouTube / Vimeo URL pada satu baris penuh
    if (/^https?:\/\/\S+$/.test(trimmed)) {
      const embed = parseVideoEmbed(trimmed);
      if (embed) {
        blocks.push({
          type: 'video',
          embedUrl: embed.embedUrl,
          rawUrl: embed.rawUrl,
          provider: embed.provider
        });
        i++;
        continue;
      }
    }

    // 6. Standalone image: ![caption](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1].trim();
      const safeSrc = resolveSafeMediaSrc(imgMatch[2], resolveMediaId);
      if (safeSrc) {
        blocks.push({
          type: 'image',
          alt,
          src: safeSrc,
          caption: alt || undefined
        });
        i++;
        continue;
      }
    }

    // 7. Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: InlineToken[][] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        const cleaned = lines[i].replace(/^>\s?/, '');
        quoteLines.push(parseInline(cleaned, resolveMediaId));
        i++;
      }
      blocks.push({ type: 'quote', lines: quoteLines });
      continue;
    }

    // 8. Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headerCells = splitTableRow(line).map((c) => parseInline(c, resolveMediaId));
      const rows: InlineToken[][][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitTableRow(lines[i]).map((c) => parseInline(c, resolveMediaId)));
        i++;
      }
      blocks.push({ type: 'table', headers: headerCells, rows });
      continue;
    }

    // 9. Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*+]\s+/, '');
        items.push(parseInline(itemText, resolveMediaId));
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // 10. Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, '');
        items.push(parseInline(itemText, resolveMediaId));
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // 11. Paragraph (pertahankan newline tunggal agar backward-compatible dengan artikel lama)
    const paraLines: string[] = [line];
    i++;
    while (i < lines.length && !startsSpecialBlock(lines, i)) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({
      type: 'paragraph',
      tokens: parseInline(paraLines.join('\n'), resolveMediaId)
    });
  }

  return blocks;
}