/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: 'factory-floor',
      // Keep production resources on accidental removal; tear down other stages.
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      home: 'aws',
      providers: { aws: { region: 'us-east-1' } },
    };
  },
  // `production` and `dev` have addresses of their own. A ticket's stage, such as `zzf-110`, gets the one AWS
  // gives it, which the workflow reads from `url` below, and is removed with the ticket's branch.
  // @spec HOST-005, HOST-010, HOST-011, HOST-012, HOST-013, HOST-014, HOST-015, HOST-017, HOST-020, HOST-021, HOST-022
  async run() {
    const { cacheRules, domainFor, hasRunData, SENDER, senderPolicy, senderTrust } = await import('./deploy/hosting');
    const domain = domainFor($app.stage);
    const router = new sst.aws.Router('Address', {
      domain: domain ? { name: domain } : undefined,
      transform: {
        cdn: (args) => {
          // AWS's own "SimpleCORS" rule: any page may read what is here, which is all public. It also covers
          // answers with status 404, so that the dev page can tell "no file yet" from "no answer".
          args.defaultCacheBehavior = { ...(args.defaultCacheBehavior as object), responseHeadersPolicyId: '60669652-455b-4ae9-85a4-c4c02393f86c' } as typeof args.defaultCacheBehavior;
        },
      },
    });
    // The stage is baked into the build; it decides about the page's name, the made-up day and the counting of visits.
    new sst.aws.StaticSite('Page', {
      build: { command: 'npm run build', output: 'dist' },
      environment: { VITE_STAGE: $app.stage },
      router: { instance: router },
      assets: { fileOptions: cacheRules.map(({ files, cacheControl }) => ({ files, cacheControl })) },
    });
    if (!hasRunData($app.stage)) return { url: router.url };

    // Apart from the page's files, of which a deploy removes everything the build did not make.
    const onlyHere = { principals: [{ type: 'service' as const, identifiers: ['cloudfront.amazonaws.com'] }], conditions: [{ test: 'StringEquals', variable: 'aws:SourceArn', values: [router.nodes.cdn.nodes.distribution.arn] }] };
    const data = new sst.aws.Bucket('RunData', {
      cors: false,
      policy: [
        { ...onlyHere, actions: ['s3:GetObject'], paths: ['runs.json'] },
        // Without it S3 answers 403 for a file that is not there. The one address below leads to one file, never to a list.
        { ...onlyHere, actions: ['s3:ListBucket'], paths: [''] },
      ],
    });
    router.routeBucket('/data/runs.json', data, { rewrite: { regex: '^.*$', to: '/runs.json' } });

    const andrei = $interpolate`arn:aws:iam::${aws.getCallerIdentityOutput().accountId}:user/${SENDER}`;
    const role = new aws.iam.Role('Sender', { description: 'Lets the software factory send runs.json', assumeRolePolicy: andrei.apply((arn) => JSON.stringify(senderTrust(arn))) });
    new aws.iam.RolePolicy('SenderPolicy', { role: role.id, policy: data.arn.apply((arn) => JSON.stringify(senderPolicy(arn))) });
    return { url: router.url, bucket: data.name, role: role.arn };
  },
});
