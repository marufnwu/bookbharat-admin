import React from 'react';
import { HelpCircle } from 'lucide-react';

/**
 * Per-field help.
 *
 * Every claim here was checked against Google's own documentation on
 * 2026-11-29. Two strings in the previous version asserted rules that Google
 * denies — they are corrected below and the reason is recorded inline, because
 * telling an editor to optimise for a rule that does not exist is worse than
 * telling them nothing.
 */

interface SeoFieldHelpProps {
  field: 'focus_keyword' | 'meta_title' | 'meta_description' | 'meta_keywords' | 'canonical_url' | 'slug';
}

interface HelpText {
  what: string;
  why: string;
  best: string;
}

const HELP_CONTENT: Record<SeoFieldHelpProps['field'], HelpText> = {
  focus_keyword: {
    what: 'The single search term you most want this book to be found for.',
    why: 'This is an internal planning aid for BookBharat — Google has no field like it, so it is not sent anywhere.',
    best: 'Think like a customer: what would they type into Google? Use "bangla novel", not "novel bangla book buy online cheap".',
  },
  meta_title: {
    what: 'The title Google may show as the blue clickable link in search results.',
    why: 'Google can build a title from the page itself, but then you do not control the wording. A clear title helps people recognise the book.',
    best: 'Put the book name first, then the author. There is no length limit, but anything past roughly 60 characters is usually cut off on narrow screens.',
  },
  meta_description: {
    what: 'The sentence Google may show under your title in search results.',
    why: 'Google writes this from the page content and only uses your text when it fits better, so this is an opportunity rather than a requirement.',
    best: 'Say what makes this edition worth buying. BookBharat shortens anything past 160 characters.',
  },
  meta_keywords: {
    what: 'Comma-separated keywords for BookBharat’s own on-site search.',
    why: 'Google Search does not use this field at all — it has no effect on indexing or ranking.',
    best: 'Include the book name, author, category and language. This only helps customers find the book inside this site.',
  },
  canonical_url: {
    what: 'An override telling Google this page is a copy of another page.',
    why: 'BookBharat ignores this field: a product’s canonical is always its own URL, so editing it changes nothing.',
    best: 'Leave it blank. To fix duplicate pages, change the URL slug instead.',
  },
  slug: {
    what: 'The last part of the address, e.g. bookbharat.com/products/pather-panchali.',
    why: 'A readable URL is easier to share and tells people what the page is about.',
    best: 'Short, lowercase, hyphenated. Bangla characters are allowed. Example: "pather-panchali-bangla-upanyash".',
  },
};

const SeoFieldHelp: React.FC<SeoFieldHelpProps> = ({ field }) => {
  const content = HELP_CONTENT[field];
  if (!content) return null;

  return (
    <span className="group relative inline-flex items-center">
      <button
        type="button"
        className="inline-flex items-center text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 rounded"
        aria-label={`Help for ${field.replace(/_/g, ' ')}`}
        aria-describedby={`help-${field}`}
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span
        id={`help-${field}`}
        role="tooltip"
        className="pointer-events-none invisible absolute left-0 top-full z-20 mt-1 w-72 rounded-lg border border-gray-200 bg-white p-3 text-left opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        <span className="block text-xs font-semibold text-gray-900">{content.what}</span>
        <span className="mt-1 block text-xs text-gray-600">{content.why}</span>
        <span className="mt-1.5 block text-xs text-primary-700">{content.best}</span>
      </span>
    </span>
  );
};

export default SeoFieldHelp;
