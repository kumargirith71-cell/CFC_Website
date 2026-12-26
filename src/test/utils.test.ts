import { describe, expect, it } from 'vitest';
import {
  formatDateRange,
  formatFileSize,
  parseLineList,
  parseNavItems,
  parseSectionOrder,
  parseStringList,
  resolveMediaUrl,
} from '@/lib/utils';

describe('frontend utils', () => {
  it('parses comma-separated, JSON array, and array string lists', () => {
    expect(parseStringList('Java, Spring Boot, MySQL')).toEqual([
      'Java',
      'Spring Boot',
      'MySQL',
    ]);
    expect(parseStringList('["Docker","AWS"]')).toEqual(['Docker', 'AWS']);
    expect(parseStringList(['React', ' TypeScript '])).toEqual(['React', 'TypeScript']);
    expect(parseStringList(null)).toEqual([]);
  });

  it('parses multi-line bullet lists cleanly', () => {
    expect(parseLineList('- Built APIs\n• Tuned SQL\nDeployed Docker')).toEqual([
      'Built APIs',
      'Tuned SQL',
      'Deployed Docker',
    ]);
  });

  it('handles unspecified dates without inventing placeholders', () => {
    expect(formatDateRange(null, null, false)).toBeNull();
    expect(formatDateRange('', '', false)).toBeNull();
    expect(formatDateRange('2024-01', null, true)).toBe('Jan 2024 — Present');
  });

  it('resolves local and external media URLs safely', () => {
    expect(resolveMediaUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
    expect(resolveMediaUrl('/assets/girith-reference.jpg')).toBe('/assets/girith-reference.jpg');
    expect(resolveMediaUrl('/api/media/images/abc.png')).toBe('/api/media/images/abc.png');
    expect(resolveMediaUrl(null)).toBeNull();
  });

  it('parses nav items and section order with defaults', () => {
    const nav = parseNavItems(null);
    expect(nav.length).toBeGreaterThan(0);
    expect(parseSectionOrder('projects,about')).toContain('skills');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });
});
