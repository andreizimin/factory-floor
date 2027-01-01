import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fileAt, moments } from '../src/feed/made-up-day';
import { cacheControlFor, cacheRules, domainFor, hasRunData, IMMUTABLE, NO_CACHE, readableByAnySite, RUN_DATA, senderPolicy, senderTrust, stageName } from './hosting';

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

type Config = { app(input: { stage: string }): { removal: string }; run(): Promise<{ url: string }> };

/** sst.config.ts as SST reads it, with stand-ins for the globals SST provides. */
async function sstConfig(stage: string) {
  const later = (value: unknown) => ({ apply: (f: (v: unknown) => unknown) => f(value) });
  const domains: unknown[] = [];
  const builtFor: unknown[] = [];
  const headerRules: unknown[] = [];
  class ResponseHeadersPolicy {
    id: string;
    constructor(name: string, args: unknown) {
      this.id = `id of ${name}`;
      headerRules.push({ id: this.id, args });
    }
  }
  let behavior: unknown;
  class Router {
    url = `https://${stage}.example.net`;
    nodes = { cdn: { nodes: { distribution: { arn: 'arn:cdn' } } } };
    constructor(_name: string, args: { domain?: unknown; transform: { cdn(args: { defaultCacheBehavior: unknown }): void } }) {
      domains.push(args.domain);
      const cdn = { defaultCacheBehavior: { compress: true } };
      args.transform.cdn(cdn);
      behavior = cdn.defaultCacheBehavior;
    }
    routeBucket() {}
  }
  class StaticSite {
    constructor(_name: string, args: { environment: unknown }) {
      builtFor.push(args.environment);
    }
  }
  class Bucket {
    name = 'data';
    arn = later('arn:data');
  }
  class Role {
    id = 'role';
    arn = 'arn:role';
  }
  vi.stubGlobal('$config', (c: Config) => c);
  vi.stubGlobal('$app', { stage });
  vi.stubGlobal('$interpolate', () => later('arn:user'));
  vi.stubGlobal('sst', { aws: { Router, StaticSite, Bucket } });
  vi.stubGlobal('aws', { cloudfront: { ResponseHeadersPolicy }, iam: { Role, RolePolicy: class {} }, getCallerIdentityOutput: () => ({ accountId: '1' }) });
  const path = resolve('sst.config.ts');
  const config = ((await import(/* @vite-ignore */ path)) as { default: Config }).default;
  const url = (await config.run()).url;
  return { settings: { removal: config.app({ stage }).removal, url, domains, builtFor }, headerRules, behavior };
}

describe('the stages', () => {
  afterEach(() => vi.unstubAllGlobals());

  // @spec HOST-001, HOST-005
  it.each([
    ['production', 'retain', { name: 'andrei-factory.andreizimin.com' }],
    ['dev', 'remove', { name: 'andrei-factory-dev.andreizimin.com' }],
    ['zzf-110', 'remove', undefined],
  ])('%s gives its address, and on removal is set to %s', async (stage, removal, domain) => {
    expect((await sstConfig(stage)).settings).toEqual({ removal, url: `https://${stage}.example.net`, domains: [domain], builtFor: [{ VITE_STAGE: stage }] });
  });
  // @spec HOST-015
  it.each(['production', 'dev', 'zzf-110'])('%s lets any site read what its address gives', async (stage) => {
    const { headerRules, behavior } = await sstConfig(stage);
    expect(headerRules).toEqual([{ id: expect.any(String), args: readableByAnySite }]);
    expect(behavior).toEqual({ compress: true, responseHeadersPolicyId: (headerRules[0] as { id: string }).id });
    expect(readableByAnySite.corsConfig).toEqual({
      accessControlAllowOrigins: { items: ['*'] },
      accessControlAllowHeaders: { items: ['*'] },
      accessControlAllowMethods: { items: ['GET', 'HEAD'] },
      accessControlAllowCredentials: false,
      originOverride: true,
    });
  });
  // @spec HOST-004
  it('have a name to show, other than production', () => {
    expect(['production', 'dev', 'zzf-110', undefined, ''].map(stageName)).toEqual([null, 'DEV', 'ZZF-110', 'LOCAL', 'LOCAL']);
  });
});

describe('the build', () => {
  const out = mkdtempSync(join(tmpdir(), 'floor-build-'));
  const files = (stage: string) => readdirSync(join(out, stage), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(join(out, stage).length + 1));
  const text = (stage: string) => files(stage).filter((f) => /\.(js|html|css|json|txt)$/.test(f)).map((f) => readFileSync(join(out, stage, f), 'utf8')).join('\n');
  const html = (stage: string) => new Page(readFileSync(join(out, stage, 'index.html'), 'utf8'));
  beforeAll(async () => {
    const before = process.env['VITE_STAGE'];
    for (const stage of ['dev', 'production', 'zzf-110', 'none']) {
      if (stage === 'none') delete process.env['VITE_STAGE'];
      else process.env['VITE_STAGE'] = stage;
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
      for (const name of ['description', 'og:title', 'og:description']) expect(page.meta(name)).toMatch(/\w/);
      const picture = page.meta('og:image')!;
      expect(files(stage)).toContain(new URL(picture).pathname.slice(1));
    }
  });
  // @spec HOST-004
  it('has the name of the stage first in its title', () => {
    expect(['production', 'dev', 'zzf-110', 'none'].map((s) => html(s).title)).toEqual(['Factory floor', 'DEV Factory floor', 'ZZF-110 Factory floor', 'LOCAL Factory floor']);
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
