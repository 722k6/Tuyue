import { validateActivityDraft, type ActivityDraftInput } from '../src/index';
import { describe, expect, it } from 'vitest';

const valid: ActivityDraftInput = {
  name: '冬季试驾季',
  coverImageUrl: '/mock/activity.webp',
  startsAt: '2026-12-01T00:00:00.000Z',
  endsAt: '2027-01-01T00:00:00.000Z',
  summary: '冬季试驾活动',
  published: true,
  showOnHomeBanner: true,
  bannerImageUrl: '/static/uploads/banner.webp',
  bannerLink: '/activities/activity-001',
  bannerOrder: 2,
};

describe('US-ADM-31 首页 banner 校验', () => {
  it('允许站内路径或 https 跳转链接', () => {
    expect(validateActivityDraft(valid)).toEqual([]);
    expect(validateActivityDraft({ ...valid, bannerLink: 'https://example.com/event' })).toEqual(
      [],
    );
  });

  it('上首页时要求图片、合法链接和非负整数顺序', () => {
    const errors = validateActivityDraft({
      ...valid,
      bannerImageUrl: '',
      bannerLink: 'javascript:alert(1)',
      bannerOrder: -1,
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'bannerImageUrl' }),
        expect.objectContaining({ field: 'bannerLink' }),
        expect.objectContaining({ field: 'bannerOrder' }),
      ]),
    );
  });
});
