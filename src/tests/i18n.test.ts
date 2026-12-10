import { describe, expect, it } from 'vitest';
import { t, TRANSLATIONS } from '../i18n/translations';

describe('Multilingual i18n Dictionary', () => {
  it('provides non-empty Hindi and Telugu translations for every English UI key', () => {
    const enKeys = Object.keys(TRANSLATIONS.en);
    expect(enKeys.length).toBeGreaterThan(20);

    for (const key of enKeys) {
      expect(t('en', key).trim().length).toBeGreaterThan(0);
      expect(TRANSLATIONS.hi[key]?.trim().length).toBeGreaterThan(0);
      expect(TRANSLATIONS.te[key]?.trim().length).toBeGreaterThan(0);
    }
  });
});
