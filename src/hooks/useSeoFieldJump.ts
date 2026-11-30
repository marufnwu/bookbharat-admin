import { useEffect, useState } from 'react';

export function useSeoFieldJump(activeTab: string, openTab: (tab: string) => void) {
  const [target, setTarget] = useState<{ tab: string; selector: string } | null>(null);

  useEffect(() => {
    if (!target || target.tab !== activeTab) return;
    const field = document.querySelector<HTMLElement>(target.selector);
    const focusTarget = field ?? (target.selector.startsWith('#product-description')
      ? document.getElementById('product-description') : null);
    focusTarget?.focus({ preventScroll: true });
    focusTarget?.scrollIntoView({ block: 'center' });
    setTarget(null);
  }, [activeTab, target]);

  return (field: string) => {
    const locations: Record<string, { tab: string; selector: string }> = {
      images: { tab: 'images', selector: '#product-images-heading' },
      description: { tab: 'basic', selector: '#product-description [contenteditable="true"]' },
      short_description: { tab: 'basic', selector: '[name="short_description"]' },
      isbn: { tab: 'basic', selector: '[name="isbn"]' },
      slug: { tab: 'basic', selector: '[name="slug"]' },
      meta_title: { tab: 'seo', selector: '#search-meta-title' },
      meta_description: { tab: 'seo', selector: '#search-meta-description' },
      canonical_url: { tab: 'seo', selector: '#search-advanced summary' },
    };
    const location = locations[field];
    if (!location) return;
    setTarget(location);
    openTab(location.tab);
  };
}
