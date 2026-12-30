// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseAddress, phoneMayLoad } from '../vite/phoneRelay';

describe('what the phone server gives out', () => {
  it('serves the phone page and its fonts', () => {
    for (const url of ['/phone.html', '/src/phone/main.ts?t=1', '/node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2'])
      expect(phoneMayLoad(url), url).toBe(true);
  });

  it('keeps everything else off the network', () => {
    for (const url of [
      undefined,
      '/',
      '/package.json',
      '/node_modules/.vite/phone-cert-192.168.1.2.json',
      '/src/phone/../../package.json',
      '/src/phone/..%2f..%2fpackage.json',
      '/node_modules/@fontsource/inter/files/../package.json',
      '/@fs/etc/hosts',
    ])
      expect(phoneMayLoad(url), url).toBe(false);
  });

  it('survives an address that makes no sense', () => {
    expect(parseAddress('//')).toBeNull();
    expect(parseAddress('/phone-relay?token=a')?.pathname).toBe('/phone-relay');
  });
});
