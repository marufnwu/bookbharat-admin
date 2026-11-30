/**
 * Product SEO advisories — instant, client-side, non-blocking.
 *
 * Replaces the /100 "SEO score" in `seoScore.ts`, which is not a measurement:
 * failing checks contribute 0 to both the numerator and the denominator, so
 * writing a description LOWERS the score until it crosses the word target and
 * an empty description scores 89. Verified by executing that module:
 *
 *   words=  0  score=89   words= 50  score=86
 *   words=150  score=84   words=300  score=90
 *
 * Every finding here is a pure fact about the form state. Nothing reads the
 * network, the clock or a global. Nothing blocks a save — only the backend's
 * own column limits reject (meta_title > 255, meta_description > 500 at
 * Admin/ProductController.php:122-159), and those stay where they are.
 *
 * Severity rationale for every check, with the source that owns the rule, is in
 * docs/research/2026-11-29-instant-client-side-seo-advisories-primary-research.md §3.
 */

import { stripHtml } from './storefrontSearchPreview';

export type SeoSeverity = 'high' | 'medium' | 'info';

export interface SeoFinding {
  /** Stable identifier, e.g. `title.duplicate`. Used for dedupe and tests. */
  id: string;
  severity: SeoSeverity;
  /** DOM id of the input this concerns, so the UI can link to it. */
  fieldId: string;
  /** The single sentence shown to the editor. */
  message: string;
  /** Optional secondary line, e.g. "54 other products". */
  detail?: string;
}

export interface SeoReport {
  findings: SeoFinding[];
  counts: Record<SeoSeverity, number>;
  passed: number;
  total: number;
}

export interface ProductSeoInput {
  name?: string;
  slug?: string;
  description?: string;
  short_description?: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  focus_keyword?: string;
  isbn?: string;
  canonical_url?: string;
  images?: unknown[];
  existingImages?: unknown[];
  imageAltTexts?: string[];
}

/**
 * Precomputed catalogue index, built ONCE when the form mounts.
 *
 * Kept out of the per-keystroke path deliberately: normalising 3,333 product
 * titles on every keystroke would be wasteful, so the map is built once and
 * each render is a single lookup.
 */
export interface SeoTitleIndex {
  /** normalised title -> number of products using it */
  titles: Map<string, number>;
  /** normalised meta description -> number of products using it */
  descriptions: Map<string, number>;
  /** normalised title -> up to N links to the offending products */
  titleExamples: Map<string, { id?: number; name?: string }[]>;
}

const SEVERITY_ORDER: Record<SeoSeverity, number> = { high: 0, medium: 1, info: 2 };

/** Field order used as the tie-breaker so the list never jumps between renders. */
const FIELD_ORDER = [
  'name',
  'meta_title',
  'meta_description',
  'description',
  'isbn',
  'images',
  'slug',
  'canonical_url',
  'meta_keywords',
];

export function normaliseForKey(text: string | undefined | null): string {
  return (text || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function countWords(text: string | undefined | null): number {
  return (text || '')
    .replace(/<[^>]*>/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

/**
 * Unicode-safe slug validation — mirrors the backend regex exactly
 * (Admin/ProductController.php:117) and `src/utils/slug.ts:29`.
 * Bengali letters and combining marks are valid; a space or `&` is not.
 */
export function isValidSlug(value: string): boolean {
  return /^[\p{L}\p{N}\p{M}]+(?:-[\p{L}\p{N}\p{M}]+)*$/u.test(value);
}

/** ISBN-13 only. Google Book actions do not accept ISBN-10. */
export function isValidIsbn13(value: string): boolean {
  const digits = (value || '').replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(digits)) return false;

  // Checksum: sum(odd positions) + 3 * sum(even positions) must be divisible by 10.
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits[12]);
}

/**
 * The number of checks that ALWAYS apply to a product, used as the fixed
 * denominator. Every one of these has a defined answer for a blank form.
 *
 * Must be kept in step with the `check()` calls below. Verified by
 * `passed + failures <= CORE_CHECK_COUNT` in the tests.
 */
const CORE_CHECK_COUNT = 6; // title, description, short_description, isbn, image, slug

const BENGALI_RANGE = /[\u0980-\u09FF]/;
const LATIN_RANGE = /[A-Za-z]/;

/**
 * Build the catalogue index used for duplicate detection.
 *
 * `selfId`/`selfSlug` are excluded so a product never reports itself as its own
 * duplicate when editing an existing record.
 */
export function buildSeoTitleIndex(
  products: Array<{ id?: number; name?: string; slug?: string; meta_title?: string; meta_description?: string }>,
  selfId?: number | string | null,
  selfSlug?: string | null,
): SeoTitleIndex {
  const titles = new Map<string, number>();
  const descriptions = new Map<string, number>();
  const titleExamples = new Map<string, { id?: number; name?: string }[]>();

  for (const product of products) {
    const isSelf =
      (selfId != null && String(product.id) === String(selfId)) ||
      (!!selfSlug && !!product.slug && product.slug === selfSlug);
    if (isSelf) continue;

    const titleKey = normaliseForKey(product.meta_title || product.name);
    if (titleKey) {
      titles.set(titleKey, (titles.get(titleKey) || 0) + 1);
      const examples = titleExamples.get(titleKey) || [];
      if (examples.length < 5) {
        examples.push({ id: product.id, name: product.name });
      }
      titleExamples.set(titleKey, examples);
    }

    const descKey = normaliseForKey(product.meta_description);
    if (descKey) {
      descriptions.set(descKey, (descriptions.get(descKey) || 0) + 1);
    }
  }

  return { titles, descriptions, titleExamples };
}

/**
 * Run every check and return the findings sorted high -> medium -> info.
 *
 * @param form    current form state
 * @param index   catalogue index, or `null` while it is still loading. When
 *                null the duplicate checks are ABSENT rather than passing or
 *                failing — reporting "duplicate" because data has not arrived
 *                yet would be worse than staying quiet.
 */
export function checkProductSeo(form: ProductSeoInput, index?: SeoTitleIndex | null): SeoReport {
  const findings: SeoFinding[] = [];
  let total = 0;
  let passed = 0;

  // `check(ok, finding)` — counted. `skip()` — not applicable yet (blank field),
  // so it is excluded from both numerator and denominator.
  //
  // Why this exists: with every check counted against a blank form, 8 of 13
  // passed vacuously (nothing to duplicate, nothing to truncate) and the bar
  // opened at 62%. Excluding inapplicable checks makes 100% mean "everything
  // that could be checked, passed" instead of "you have not filled in enough to
  // fail anything yet".
  // Fixed denominator: the checks that ALWAYS apply to a product record.
  // Everything else is a finding only and never changes the percentage.
  total = CORE_CHECK_COUNT;

  /** A core check: counted, and its failure is a finding. */
  const check = (condition: boolean, finding: SeoFinding): void => {
    if (condition) {
      passed += 1;
      return;
    }
    findings.push(finding);
  };

  /** An optional observation: a finding when it fails, never counted. */
  const note = (fails: boolean, finding: SeoFinding): void => {
    if (fails) findings.push(finding);
  };

  const metaTitle = (form.meta_title || '').trim();
  const metaDescription = stripHtml(form.meta_description);
  const description = stripHtml(form.description);
  const shortDescription = stripHtml(form.short_description);
  const slug = (form.slug || '').trim();
  const isbn = (form.isbn || '').trim();
  const canonicalUrl = (form.canonical_url || '').trim();
  const name = (form.name || '').trim();
  const imageCount = (form.images?.length || 0) + (form.existingImages?.length || 0);

  // ── Title ────────────────────────────────────────────────────────────────
  // Google: "Make sure every page on your site has a title specified in the
  // <title> element." Without one Google builds the title from page content and
  // the operator loses control of the wording.
  check(metaTitle.length > 0, {
    id: 'title.missing',
    severity: 'info',
    fieldId: 'meta_title',
    message: 'No custom meta title. BookBharat uses the book name and author when available.',
  });

  if (index && (metaTitle.length > 0 || name.length > 0)) {
    const key = normaliseForKey(metaTitle || name);
    const duplicateCount = key ? index.titles.get(key) || 0 : 0;
    note(duplicateCount > 0, {
      id: 'title.duplicate',
      severity: 'high',
      fieldId: 'meta_title',
      message:
        duplicateCount > 0
          ? `This title is already used by ${duplicateCount} other ${duplicateCount === 1 ? 'product' : 'products'}. Use the author, edition or format to help readers distinguish them.`
          : '',
      detail:
        duplicateCount > 0
          ? index.titleExamples.get(key)?.map((p) => p.name).filter(Boolean).slice(0, 3).join(' · ')
          : undefined,
    });
  }

  // Script matching: only flag when the name is Bengali-ONLY and the title has
  // no Bengali at all.
  //
  // The previous predicate fired whenever the name contained *any* Bengali and
  // the title contained Latin. Measured against the live catalogue that was
  // 1,183 rows and EVERY ONE was a false positive: this catalogue's names are
  // deliberately bilingual ("Jogajog by Rabindranath Tagore | যোগাযোগ"), and a
  // Latin meta_title is the intended choice for the Latin half. Zero of the 130
  // Bengali-only names were among them. A check that flags the intended design
  // on 35% of the catalogue is how a panel gets ignored — see
  // docs/research/2026-11-29-admin-seo-workflow-ergonomics-primary-research.md §5.1
  const nameIsBengaliOnly = BENGALI_RANGE.test(name) && !LATIN_RANGE.test(name);
  const titleHasBengali = BENGALI_RANGE.test(metaTitle);
  const scriptMismatch = metaTitle.length > 0 && nameIsBengaliOnly && !titleHasBengali;
  note(scriptMismatch, {
    id: 'title.script_mismatch',
    severity: 'medium',
    fieldId: 'meta_title',
    message: 'The product name is in Bengali but the title contains no Bengali. Google may replace the title with text from the page.',
  });

  // Display outcome, never a defect. Google: "there's no limit on how long a
  // <title> element can be". Info only, and worded as such.
  if (metaTitle.length > 0) note(metaTitle.length > 60, {
    id: 'title.display_truncation',
    severity: 'info',
    fieldId: 'meta_title',
    message: 'Over ~60 characters. Search results may cut this off on narrow screens — this is a display outcome, not an error.',
  });

  // ── Description ──────────────────────────────────────────────────────────
  check(description.length > 0, {
    id: 'description.empty',
    severity: 'medium',
    fieldId: 'description',
    message: 'Add a book description before saving. Start with a short summary verified against the book or publisher.',
  });

  // Tracked separately so a short description is not mistaken for the long one.
  check(shortDescription.length > 0, {
    id: 'short_description.empty',
    severity: 'info',
    fieldId: 'short_description',
    message: 'Add a short summary if you want to control the wording used in previews.',
  });

  if (name) note(!metaDescription, {
    id: 'meta_description.default',
    severity: 'info',
    fieldId: 'meta_description',
    message: 'No custom meta description. BookBharat uses the book summary or other available details.',
  });

  if (index && metaDescription) {
    const descKey = normaliseForKey(metaDescription);
    const descDuplicates = descKey ? index.descriptions.get(descKey) || 0 : 0;
    note(descDuplicates > 0, {
      id: 'description.duplicate',
      severity: 'medium',
      fieldId: 'meta_description',
      message: `This meta description is identical to ${descDuplicates} other ${descDuplicates === 1 ? 'product' : 'products'}' and so will not distinguish between them.`,
    });
  }

  // The storefront truncates its own metadata at 160 chars, so the tail is
  // wasted. This is OUR limit, not Google's — label it as ours.
  if (metaDescription.length > 0) note(metaDescription.length > 160, {
    id: 'description.over_house_cap',
    severity: 'info',
    fieldId: 'meta_description',
    message: 'Over 160 characters. BookBharat’s own metadata truncates at 160, so the tail will not be shown — this is our limit, not Google’s.',
  });

  // ── Identifiers ──────────────────────────────────────────────────────────
  if (isbn.length > 0) note(!isValidIsbn13(isbn), {
    id: 'isbn.malformed',
    severity: 'medium',
    fieldId: 'isbn',
    message: 'This is not a valid 13-digit ISBN with a correct checksum. Book actions will not accept it.',
  });

  // Never a nag-loop: many Bengali reprints genuinely have no ISBN.
  check(isbn.length > 0, {
    id: 'isbn.missing',
    severity: 'info',
    fieldId: 'isbn',
    message: 'No ISBN. Book actions need one and merchant matching is weaker without it — but many reprints genuinely have none.',
  });

  // ── Images ───────────────────────────────────────────────────────────────
  // The one check whose failure is a hard Merchant Center exclusion.
  check(imageCount > 0, {
    id: 'images.missing',
    severity: 'high',
    fieldId: 'images',
    message: 'No image. A product without an image cannot appear in merchant listings.',
  });

  const altTexts = form.imageAltTexts || [];
  const missingAlt = altTexts.filter((t) => !String(t || '').trim()).length;
  // Absent rather than imperfect: no images is a HIGH finding above, so it
  // must not also earn a pass here. Alt text is our own accessibility bar,
  // not a Google rule, so the finding stays informational.
  if (imageCount > 0) {
    note(missingAlt > 0, {
      id: 'image.alt_missing',
      severity: 'info',
      fieldId: 'images',
      message: `${missingAlt} ${missingAlt === 1 ? 'image has' : 'images have'} no alt text. This is an accessibility requirement (WCAG 1.1.1) and also helps image search.`,
    });
  }

  // ── URL ──────────────────────────────────────────────────────────────────
  // The only check that mirrors a real rejection by the backend.
  if (slug !== '') note(!isValidSlug(slug), {
    id: 'slug.invalid',
    severity: 'high',
    fieldId: 'slug',
    message: 'This slug will be rejected when you save. Use letters, numbers and single hyphens only.',
  });

  check(slug !== '', {
    id: 'slug.missing',
    severity: 'info',
    fieldId: 'slug',
    message: 'BookBharat will generate the URL from the book name when you save.',
  });

  // canonical_url: NOTE ONLY, never counted.
  //
  // The storefront ignores this column — the canonical is always the product's
  // own URL — and the field is no longer shown on the form. It used to be a
  // `check()` that passed on every blank value, which handed every product one
  // free point toward the denominator.
  if (canonicalUrl !== '') {
    findings.push({
      id: 'canonical.ignored',
      severity: 'info',
      fieldId: 'canonical_url',
      message: 'BookBharat does not use this field — the canonical is always the product’s own URL, so this value has no effect.',
    });
  }


  findings.sort((a, b) => {
    const bySeverity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (bySeverity !== 0) return bySeverity;
    const byField = FIELD_ORDER.indexOf(a.fieldId) - FIELD_ORDER.indexOf(b.fieldId);
    if (byField !== 0) return byField;
    return a.id.localeCompare(b.id);
  });

  return {
    findings,
    counts: {
      high: findings.filter((f) => f.severity === 'high').length,
      medium: findings.filter((f) => f.severity === 'medium').length,
      info: findings.filter((f) => f.severity === 'info').length,
    },
    passed,
    total,
  };
}

/** Highest severity present, or null when there is nothing to report. */
export function topSeverity(report: SeoReport): SeoSeverity | null {
  if (report.counts.high > 0) return 'high';
  if (report.counts.medium > 0) return 'medium';
  if (report.counts.info > 0) return 'info';
  return null;
}

/** Compact human summary: "2 high · 1 medium · 3 info". Never a percentage. */
export function formatCounts(report: SeoReport): string {
  const parts: string[] = [];
  if (report.counts.high) parts.push(`${report.counts.high} high`);
  if (report.counts.medium) parts.push(`${report.counts.medium} medium`);
  if (report.counts.info) parts.push(`${report.counts.info} info`);
  return parts.length ? parts.join(' · ') : 'No issues found';
}
