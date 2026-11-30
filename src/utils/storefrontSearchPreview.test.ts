import { storefrontSearchPreview } from './storefrontSearchPreview';

test('uses the short summary ahead of full catalogue copy and keeps a custom title intact', () => {
  const title = 'A complete edition title with identifying details that may be longer than sixty characters';
  const preview = storefrontSearchPreview({
    name: 'River Stories', author: 'Rina Sen', meta_title: title,
    short_description: '<p>Rivers &amp; boats</p>', description: 'Long description',
    slug: String.fromCodePoint(0x09ac),
  });
  expect(preview).toEqual({ title, description: 'Rivers & boats', path: '/products/%E0%A6%AC' });
});

test('sanitizes and shortens custom metadata and avoids repeating the author in generated titles', () => {
  const preview = storefrontSearchPreview({
    name: 'River Stories by Rina Sen', author: 'Rina Sen',
    meta_description: '<p>' + 'A short phrase '.repeat(15) + '</p>',
    short_description: 'Fallback text',
  });
  expect(preview.title).toBe('River Stories by Rina Sen | BookBharat');
  expect(preview.description.length).toBeLessThanOrEqual(161);
  expect(preview.description).toMatch(/^A short phrase/);
  expect(preview.description).not.toContain('<p>');
});
