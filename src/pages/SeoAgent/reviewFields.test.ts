import { previewText, reviewFields } from './reviewFields';
import type { SeoProposal } from '../../types/seoAgent';

const proposal = (overrides: Partial<SeoProposal> = {}): SeoProposal => ({
  id: 1, proposal_id: 'test', run_id: null, type: 'seo_fields', entity_type: 'product', entity_id: 1,
  payload_json: { fields: { meta_title: 'Correct title' } }, risk: 'low', evidence_json: null,
  status: 'pending', reviewed_by: null, reviewed_at: null, review_note: null, created_at: '2026-11-30',
  current_values: { meta_title: 'Old title' }, ...overrides,
});

test('unknown and technical fields cannot enter the simple publishing flow', () => {
  expect(reviewFields(proposal({ payload_json: { fields: { meta_title: 'Good', price: 1 } } }))).toBeNull();
  expect(reviewFields(proposal({ type: 'canonical' }))).toBeNull();
  expect(reviewFields(proposal({ risk: 'needs_data' }))).toBeNull();
});
test('every field that will be published is included in the before/after preview', () => {
  expect(reviewFields(proposal())).toEqual([{ field: 'meta_title', label: 'Meta title', current: 'Old title', proposed: 'Correct title' }]);
  expect(reviewFields(proposal({ payload_json: { fields: { description: '<p>Book facts</p>' } } }))?.[0].label).toBe('Book description');
});
test('HTML content is previewed as text without executing markup', () => {
  expect(previewText('<p>Book <strong>facts</strong></p><img onerror="alert(1)" />')).toBe('Book facts');
});

test('internal links need a server-resolved book preview before entering simple review', () => {
 expect(reviewFields(proposal({ type: 'internal_link' }))).toBeNull();
 expect(reviewFields(proposal({ type: 'internal_link', internal_link: {target_name:'Related book', target_path:'/products/related-book', anchor:'Related book'} }))).toEqual([]);
});
