// Hosting rules, used by sst.config.ts. Free of SST imports, so that they can be tested.
export const DOMAIN = 'andrei-factory.andreizimin.com';
export const DEV_DOMAIN = 'andrei-factory-dev.andreizimin.com';
// @spec HOST-016
export const RUN_DATA = 'https://andrei-factory.andreizimin.com/data/runs.json';
export const NO_CACHE = 'public,max-age=0,no-cache';
export const IMMUTABLE = 'public,max-age=31536000,immutable';
// The later rule wins. The build puts files whose names carry a fingerprint into assets/.
// @spec HOST-030
export const cacheRules: { files: string[]; cacheControl: string }[] = [
  { files: ['**'], cacheControl: NO_CACHE },
  { files: ['assets/**'], cacheControl: IMMUTABLE },
];
export const cacheControlFor = (path: string): string | undefined => cacheRules.findLast(({ files }) => files.some((f) => path.startsWith(f.slice(0, -2))))?.cacheControl;
// @spec HOST-001
export const domainFor = (stage: string): string | undefined => ({ production: DOMAIN, dev: DEV_DOMAIN })[stage];
/** A stage's name as the page shows it, in its title and in the marker; production has none. */
// @spec HOST-004
export const stageName = (stage: string | undefined): string | null => (stage === 'production' ? null : (stage || 'local').toUpperCase());
// @spec HOST-010
export const hasRunData = (stage: string): boolean => stage === 'production';
/** What an address adds to every answer: any page may read what is here, which is all public, whatever headers its browser sends. */
// @spec HOST-015
export const readableByAnySite = {
  corsConfig: {
    accessControlAllowOrigins: { items: ['*'] },
    accessControlAllowHeaders: { items: ['*'] },
    accessControlAllowMethods: { items: ['GET', 'HEAD'] },
    accessControlAllowCredentials: false,
    originOverride: true,
  },
};
const policy = (statement: object) => ({ Version: '2012-10-17', Statement: [{ Effect: 'Allow', ...statement }] });
/** The name of Andrei's own user in the AWS account the page is in. */
export const SENDER = 'admin';
/** What the factory's role may do, and who may take it on. */
// @spec HOST-020
export const senderPolicy = (bucketArn: string): object => policy({ Action: 's3:PutObject', Resource: `${bucketArn}/runs.json` });
// @spec HOST-021
export const senderTrust = (userArn: string): object => policy({ Action: 'sts:AssumeRole', Principal: { AWS: userArn } });
