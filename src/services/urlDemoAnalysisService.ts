export interface UrlDemoSample {
  id: 'lookalike-example' | 'unverified-example';
  title: string;
  url: string;
}

export interface UrlDemoObservation {
  label: string;
  detail: string;
}

export interface UrlDemoResult {
  sampleId: UrlDemoSample['id'];
  url: string;
  classification: 'Unverified';
  protocol: string;
  hostname: string;
  path: string;
  observations: UrlDemoObservation[];
  explanation: string;
  precautions: string[];
}

export const URL_DEMO_SAMPLES: UrlDemoSample[] = [
  {
    id: 'lookalike-example',
    title: 'Suspicious Lookalike URL',
    url: 'https://paypaI-account.example.com/verify',
  },
  {
    id: 'unverified-example',
    title: 'Unverified Custom Domain',
    url: 'https://my-account.example.org/login',
  },
];

const demoResults: Record<UrlDemoSample['id'], Omit<UrlDemoResult, 'url' | 'protocol' | 'hostname' | 'path'>> = {
  'lookalike-example': {
    sampleId: 'lookalike-example',
    classification: 'Unverified',
    observations: [
      {
        label: 'Lookalike-style hostname text',
        detail:
          '“paypaI-account” uses an uppercase I in a brand-like string. Visual similarity alone does not establish impersonation.',
      },
      {
        label: 'Reserved example domain',
        detail:
          'example.com is reserved for documentation. This demo does not represent or assess a real website.',
      },
    ],
    explanation:
      'The hostname contains brand-like text and the path is /verify, but both are only visible URL strings. This example domain is reserved, and no site, ownership, or threat reputation was checked.',
    precautions: [
      'Do not enter credentials on a page reached from an unexpected message.',
      'If a real message claims to be from a service, navigate using its official app or a known address.',
    ],
  },
  'unverified-example': {
    sampleId: 'unverified-example',
    classification: 'Unverified',
    observations: [
      {
        label: 'Reserved example domain',
        detail:
          'example.org is reserved for documentation. This is an illustrative URL, not a live custom domain.',
      },
      {
        label: 'Account-related URL labels',
        detail:
          '“my-account” and /login describe host and path text; those words alone do not establish a threat.',
      },
    ],
    explanation:
      'The URL has an HTTPS scheme and an account-related hostname and path. Those structural details do not verify who controls a domain or whether a real destination is trustworthy.',
    precautions: [
      'Treat unfamiliar login links cautiously and verify the full hostname before using them.',
      'Contact the organization through a trusted channel if the link arrived unexpectedly.',
    ],
  },
};

export function analyzeUrlDemo(input: string): UrlDemoResult | null {
  const sample = URL_DEMO_SAMPLES.find(({ url }) => url === input.trim());
  if (!sample) return null;

  const parsedUrl = new URL(sample.url);
  const hostname = sample.url.replace(/^https?:\/\//i, '').split(/[/?#]/, 1)[0];
  return {
    ...demoResults[sample.id],
    url: sample.url,
    protocol: parsedUrl.protocol.replace(':', '').toUpperCase(),
    hostname,
    path: parsedUrl.pathname,
  };
}
