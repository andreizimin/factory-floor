import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileAt, moments } from '../src/feed/made-up-day';
import { cacheControlFor, cacheRules, domainFor, hasRunData, IMMUTABLE, NO_CACHE, RUN_DATA, senderPolicy, senderTrust } from './hosting';

describe('hosting', () => {
  // @spec HOST-001
  it('gives each stage its address', () => {
    expect(domainFor('production')).toBe('andrei-factory.andreizimin.com');
    expect(domainFor('dev')).toBe('andrei-factory-dev.andreizimin.com');
    expect(domainFor('mine')).toBeUndefined();
  });
  // @spec HOST-010
  it('has run data only in production', () => {
    expect(['production', 'dev', 'mine'].map(hasRunData)).toEqual([true, false, false]);
  });
  // @spec HOST-020
  it('lets the factory put one object and nothing else', () => {
    expect(senderPolicy('arn:aws:s3:::data')).toEqual({ Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: 's3:PutObject', Resource: 'arn:aws:s3:::data/runs.json' }] });
  });
  // @spec HOST-021
  it('trusts one user', () => {
    const user = 'arn:aws:iam::123456789012:user/someone';
    expect(senderTrust(user)).toEqual({ Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: 'sts:AssumeRole', Principal: { AWS: user } }] });
  });
});

describe('the build', () => {
  const out = mkdtempSync(join(tmpdir(), 'floor-build-'));
  const files = (stage: string) => readdirSync(join(out, stage), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(join(out, stage).length + 1));
  const text = (stage: string) => files(stage).filter((f) => /\.(js|html|css|json|txt)$/.test(f)).map((f) => readFileSync(join(out, stage, f), 'utf8')).join('\n');
  const html = (stage: string) => new Page(readFileSync(join(out, stage, 'index.html'), 'utf8'));
  beforeAll(async () => {
    const before = process.env['VITE_STAGE'];
    for (const stage of ['dev', 'production']) {
      process.env['VITE_STAGE'] = stage;
      await build({ logLevel: 'error', build: { outDir: join(out, stage), emptyOutDir: true } });
    }
    if (before === undefined) delete process.env['VITE_STAGE'];
    else process.env['VITE_STAGE'] = before;
  }, 120_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  // @spec FEED-030, FEED-033
  it('has the made-up day everywhere but in production', () => {
    const titles = [...new Set(moments().flatMap((m) => fileAt(0, m).runs.map((r) => r.title)))].filter((t) => t !== null);
    expect(titles.length).toBeGreaterThan(2);
    for (const words of [...titles, 'verything shown is made up']) {
      expect(text('dev')).toContain(words);
      expect(text('production')).not.toContain(words);
    }
    expect(text('production')).not.toContain('floorView');
  });
  // @spec HOST-016
  it('takes the run data from the production address', () => {
    expect(RUN_DATA).toBe('https://andrei-factory.andreizimin.com/data/runs.json');
    for (const stage of ['dev', 'production']) expect(text(stage)).toContain(RUN_DATA);
  });
  // @spec HOST-002, HOST-003
  it('keeps search engines out and dresses shared links', () => {
    for (const stage of ['dev', 'production']) {
      const page = html(stage);
      expect(page.meta('robots')).toMatch(/noindex/);
      expect(page.title).toBe('Factory floor');
      for (const name of ['description', 'og:title', 'og:description']) expect(page.meta(name)).toMatch(/\w/);
      const picture = page.meta('og:image')!;
      expect(files(stage)).toContain(new URL(picture).pathname.slice(1));
    }
  });
  // @spec BOARD-050
  it('counts visits only in production', () => {
    expect(text('production')).toContain('https://cloud.umami.is/script.js');
    expect(text('dev')).not.toContain('umami');
  });
  // @spec HOST-030
  it('has a caching rule for every file', () => {
    expect(cacheRules.length).toBeGreaterThan(0);
    const all = files('production');
    expect(all.some((f) => f.startsWith('assets/'))).toBe(true);
    for (const f of all) expect([f, cacheControlFor(f)]).toEqual([f, /^assets\/.*-[\w-]{8}\.\w+$/.test(f) ? IMMUTABLE : NO_CACHE]);
  });
});

class Page {
  constructor(private readonly html: string) {}
  get title(): string | undefined {
    return /<title>([^<]*)<\/title>/.exec(this.html)?.[1];
  }
  meta(name: string): string | undefined {
    return new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(this.html)?.[1];
  }
}
