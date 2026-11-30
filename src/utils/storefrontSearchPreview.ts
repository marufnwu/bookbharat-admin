// Keep these pure text rules aligned with storefront src/lib/seo/text.ts.
const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
};

/** Decode a numeric character entity, guarding control characters. */
function decodeEntityCode(code: number): string {
  if (!Number.isFinite(code) || code < 32 || code > 0x10ffff || Number.isNaN(code)) {
    return ' ';
  }
  // C0 control codes and a few markup-sensitive code points become spaces
  if (code < 32 || (code >= 0x7f && code < 0xa0)) return ' ';
  try {
    return String.fromCodePoint(code);
  } catch {
    return ' ';
  }
}

/** Convert an HTML string into clean single-spaced plain text. */
export function stripHtml(input?: string | null): string {
  if (!input) return '';

  return input
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote|section)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => decodeEntityCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => decodeEntityCode(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Truncate on a word boundary with an ellipsis (for meta descriptions). */
export function truncateOnWord(text: string, max: number): string {
  if (!text || text.length <= max) return text ?? '';
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** Escape a string for literal use inside a RegExp constructor. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Remove an author already embedded in a catalog name so the title template
 * doesn't render it twice ("...রিক্তা ইসলাম মায়া by Rikta Islam Maya").
 * Handles leading dash/pipe separators around the "by {author}" suffix.
 */
export function stripAuthorFromName(name: string, author?: string | null): string {
  let out = (name || '').trim();
  if (!out) return out;

  if (author) {
    const suffix = new RegExp(
      `\\s*[-–—|]*\\s*by\\s+${escapeRegExp(author)}\\s*$`,
      'i'
    );
    out = out.replace(suffix, '').trim();
  }

  // Defensive: a duplicated brand suffix typed into the catalog name
  out = out.replace(/\s*\|\s*book\s?bharat\s*$/i, '').trim();

  return out || (name || '').trim();
}


interface SearchPreviewInput {
  name?: string;
  author?: string;
  meta_title?: string;
  meta_description?: string;
  description?: string;
  short_description?: string;
  price?: number | string;
  in_stock?: boolean;
  stock_quantity?: number;
  slug?: string;
}

export function storefrontSearchPreview(product: SearchPreviewInput) {
  const name = stripAuthorFromName(product.name || '', product.author);
  const authorSuffix = product.author && !name.toLowerCase().includes(product.author.toLowerCase())
    ? ` by ${product.author}` : '';
  const generatedTitle = name ? `${name}${authorSuffix}` : '';
  const customTitle = product.meta_title?.trim();
  const title = customTitle || (generatedTitle ? `${generatedTitle} | BookBharat` : 'Book title');
  const inStock = product.in_stock ?? (product.stock_quantity ?? 0) > 0;
  const currency = String.fromCodePoint(0x20b9);
  const fallback = generatedTitle
    ? `Buy ${generatedTitle} online at BookBharat. Price: ${currency}${product.price ?? 0}. ${inStock ? 'In Stock' : 'Out of Stock'}. Fast delivery across India.`
    : '';
  const source = stripHtml(product.meta_description) || stripHtml(product.short_description) ||
    stripHtml(product.description) || fallback;
  return { title, description: truncateOnWord(source, 160), path: `/products/${encodeURIComponent(product.slug || 'book-url')}` };
}
