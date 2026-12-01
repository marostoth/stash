import { describe, expect, it } from 'vitest';
import { cn } from '@/lib/utils/cn';

describe('cn with the type scale', () => {
  it('keeps a type token next to a text color', () => {
    expect(cn('text-meta text-fg-muted')).toBe('text-meta text-fg-muted');
  });

  it('lets a later type token replace an earlier one', () => {
    expect(cn('text-title font-medium', 'text-ui')).toBe('font-medium text-ui');
  });

  it('lets a later color replace an earlier color only', () => {
    expect(cn('text-ui text-fg', 'text-accent')).toBe('text-ui text-accent');
  });
});
