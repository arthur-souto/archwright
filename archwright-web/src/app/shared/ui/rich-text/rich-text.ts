export interface InlineSegment {
  readonly kind: 'text' | 'code' | 'link';
  readonly text: string;
  readonly href?: string;
  readonly internal?: boolean;
}

const TOKEN = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseInline(source: string): readonly InlineSegment[] {
  const segments: InlineSegment[] = [];
  let last = 0;

  for (const match of source.matchAll(TOKEN)) {
    if (match.index > last) {
      segments.push({ kind: 'text', text: source.slice(last, match.index) });
    }

    const [, code, label, href] = match;

    if (code !== undefined) {
      segments.push({ kind: 'code', text: code });
    } else if (label !== undefined && href !== undefined && isSafeHref(href)) {
      segments.push({ kind: 'link', text: label, href, internal: href.startsWith('/') });
    } else {
      segments.push({ kind: 'text', text: match[0] });
    }

    last = match.index + match[0].length;
  }

  if (last < source.length) {
    segments.push({ kind: 'text', text: source.slice(last) });
  }

  return segments;
}

export function plainText(source: string): string {
  return parseInline(source)
    .map((segment) => segment.text)
    .join('');
}

function isSafeHref(href: string): boolean {
  return (
    (href.startsWith('/') && !href.startsWith('//')) ||
    href.startsWith('https://') ||
    href.startsWith('#')
  );
}
