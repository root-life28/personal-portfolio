import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ContentValidationError,
  loadPortfolioFromDisk,
  parseJsonText,
  parseMarkdownFrontmatter,
  validatePortfolioDataset,
  type RawPortfolioInput,
} from '../../src/lib/index.ts';
import {
  comparePartialDates,
  formatPartialDate,
  isValidDateRange,
  parsePartialDate,
} from '../../src/schemas/common.ts';
import type { RawNarrativeDocument } from '../../src/types/content.ts';

const FIXTURE_ROOT = path.resolve(
  process.cwd(),
  'tests/fixtures/synthetic-portfolio',
);

function loadSyntheticBase(): {
  raw: RawPortfolioInput;
  narratives: RawNarrativeDocument[];
} {
  const loaded = loadPortfolioFromDisk({
    dataDir: path.join(FIXTURE_ROOT, 'data'),
    contentDir: path.join(FIXTURE_ROOT, 'content'),
    assetRoot: path.join(FIXTURE_ROOT, 'assets'),
    forbidFixtureMarkers: false,
  });

  const raw: RawPortfolioInput = structuredClone(loaded.dataset);
  const narratives: RawNarrativeDocument[] = Array.from(
    loaded.narratives.values(),
  ).map((entry) => ({
    collection: entry.collection,
    file: entry.file,
    slug: entry.slug,
    frontmatter: { recordId: entry.recordId },
    body: entry.body,
  }));

  return { raw, narratives };
}

function expectValidationFailure(
  fn: () => unknown,
  expected: { file?: string; field?: string; recordId?: string; text?: RegExp },
): ContentValidationError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ContentValidationError);
    const validationError = error as ContentValidationError;
    const match = validationError.issues.some((issue) => {
      if (expected.file && issue.file !== expected.file) return false;
      if (expected.field && !issue.field.includes(expected.field)) return false;
      if (expected.recordId && issue.recordId !== expected.recordId)
        return false;
      if (expected.text && !expected.text.test(issue.message)) return false;
      return true;
    });
    expect(match, validationError.message).toBe(true);
    return validationError;
  }
  throw new Error('Expected ContentValidationError, but validation succeeded');
}

describe('partial dates and calendar precision', () => {
  it('accepts valid YYYY, YYYY-MM, and YYYY-MM-DD formats and rejects impossible dates', () => {
    expect(parsePartialDate('2026')?.precision).toBe('year');
    expect(parsePartialDate('2026-02')?.precision).toBe('month');
    expect(parsePartialDate('2024-02-29')?.precision).toBe('day');

    expect(parsePartialDate('2025-02-29')).toBeNull();
    expect(parsePartialDate('2026-02-30')).toBeNull();
    expect(parsePartialDate('2026-13')).toBeNull();
    expect(parsePartialDate('2026-00-10')).toBeNull();
    expect(parsePartialDate('not-a-date')).toBeNull();
  });

  it('compares partial dates deterministically and validates chronological ranges', () => {
    expect(comparePartialDates('2024', '2025')).toBeLessThan(0);
    expect(comparePartialDates('2025-01', '2025-01-15')).toBeLessThan(0);
    expect(comparePartialDates('2025-08-15', '2025-08-15')).toBe(0);

    expect(isValidDateRange('2024-05', '2024-05')).toBe(true);
    expect(isValidDateRange('2024', '2024-06')).toBe(true);
    expect(isValidDateRange('2024-06', '2024-05')).toBe(false);
    expect(isValidDateRange('2025', '2024-12-31')).toBe(false);
  });

  it('formats partial dates deterministically without timezone drift', () => {
    expect(formatPartialDate('2016')).toBe('2016');
    expect(formatPartialDate('2026-12')).toBe('Dec 2026');
    expect(formatPartialDate('2024-05-01')).toBe('May 1, 2024');
  });
});

describe('JSON parsing and schema validation', () => {
  it('validates optional education.location both when present and omitted, and rejects blank strings', () => {
    const { raw, narratives } = loadSyntheticBase();
    const validatedWithLocation = validatePortfolioDataset(raw, narratives, {
      forbidFixtureMarkers: false,
    });
    expect(validatedWithLocation.dataset.education[0]?.location).toBe(
      'Fixture City, USA',
    );

    const education = raw.education as Record<string, unknown>[];
    const withoutLocation = { ...education[0] };
    delete withoutLocation.location;
    education[0] = withoutLocation;
    const validatedWithoutLocation = validatePortfolioDataset(raw, narratives, {
      forbidFixtureMarkers: false,
    });
    expect(
      validatedWithoutLocation.dataset.education[0]?.location,
    ).toBeUndefined();

    education[0] = { ...withoutLocation, location: '   ' };
    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'education.json',
        recordId: 'education:ms-cs',
        field: 'location',
      },
    );
  });
  it('validates the full synthetic fixture dataset and normalizes DOI strings', () => {
    const portfolio = loadPortfolioFromDisk({
      dataDir: path.join(FIXTURE_ROOT, 'data'),
      contentDir: path.join(FIXTURE_ROOT, 'content'),
      assetRoot: path.join(FIXTURE_ROOT, 'assets'),
      forbidFixtureMarkers: false,
    });

    expect(portfolio.dataset.publications[0]?.doi).toBe(
      '10.1234/synthetic.2025.001',
    );
    expect(portfolio.narratives.size).toBe(4);
  });

  it('reports file context on malformed JSON syntax', () => {
    expectValidationFailure(
      () => parseJsonText('projects.json', '{ bad json'),
      {
        file: 'projects.json',
        field: '(json)',
        text: /Invalid JSON syntax/i,
      },
    );
  });

  it('rejects unknown fields (strict object contracts) with file, record, and field context', () => {
    const { raw, narratives } = loadSyntheticBase();
    const skills = raw.skills as Record<string, unknown>[];
    skills[0] = { ...skills[0], proficiencyScore: 99 };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'skills.json',
        recordId: 'skill:interest-xai',
        text: /unrecognized/i,
      },
    );
  });

  it('rejects missing required fields', () => {
    const { raw, narratives } = loadSyntheticBase();
    const projects = raw.projects as Record<string, unknown>[];
    const broken = { ...projects[0] };
    delete broken.summary;
    projects[0] = broken;

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'projects.json',
        recordId: 'project:telemetry-engine',
        field: 'summary',
      },
    );
  });

  it('rejects duplicate global IDs across collections and duplicate slugs within a collection', () => {
    const { raw, narratives } = loadSyntheticBase();
    const projects = raw.projects as Record<string, unknown>[];
    projects.push({
      ...projects[1],
      id: 'project:duplicate-slug',
    });

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'projects.json',
        recordId: 'project:duplicate-slug',
        field: 'slug',
        text: /Duplicate slug/i,
      },
    );

    const { raw: rawDupId, narratives: narDupId } = loadSyntheticBase();
    const skills = rawDupId.skills as Record<string, unknown>[];
    skills.push({
      ...skills[0],
      slug: 'distinct-slug-for-dup-id',
    });

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawDupId, narDupId, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'skills.json',
        recordId: 'skill:interest-xai',
        field: 'id',
        text: /Duplicate global ID/i,
      },
    );
  });

  it('rejects reserved route slugs', () => {
    const { raw, narratives } = loadSyntheticBase();
    const awards = raw.awards as Record<string, unknown>[];
    awards[0] = { ...awards[0], slug: 'index' };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'awards.json',
        recordId: 'award:best-demo',
        field: 'slug',
        text: /reserved route segment/i,
      },
    );
  });

  it('rejects invalid dates, reversed ranges, and current=true with endDate', () => {
    const { raw, narratives } = loadSyntheticBase();
    const experience = raw.experience as Record<string, unknown>[];
    experience[0] = { ...experience[0], endDate: '2026-01' };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'experience.json',
        recordId: 'experience:current-role',
        field: 'endDate',
        text: /current=true prohibits/i,
      },
    );

    const { raw: rawRev, narratives: narRev } = loadSyntheticBase();
    const certs = rawRev.certifications as Record<string, unknown>[];
    certs[0] = { ...certs[0], expirationDate: '2020-01-01' };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawRev, narRev, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'certifications.json',
        recordId: 'certification:cloud-sec',
        field: 'expirationDate',
        text: /cannot precede issueDate/i,
      },
    );
  });

  it('rejects unsafe URL schemes, dummy # links, and credentialId without explicit public consent', () => {
    const { raw, narratives } = loadSyntheticBase();
    const social = raw.social as Record<string, unknown>[];
    social[0] = { ...social[0], url: 'javascript:alert(1)' };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'social.json',
        recordId: 'social:github',
        field: 'url',
        text: /HTTPS URL/i,
      },
    );

    const { raw: rawHash, narratives: narHash } = loadSyntheticBase();
    const projects = rawHash.projects as Record<string, unknown>[];
    projects[0] = { ...projects[0], demoUrl: '#' };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawHash, narHash, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'projects.json',
        recordId: 'project:telemetry-engine',
        field: 'demoUrl',
      },
    );

    const { raw: rawCert, narratives: narCert } = loadSyntheticBase();
    const certs = rawCert.certifications as Record<string, unknown>[];
    certs[0] = { ...certs[0], credentialIdPublicConsent: false };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawCert, narCert, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'certifications.json',
        recordId: 'certification:cloud-sec',
        field: 'credentialIdPublicConsent',
      },
    );
  });

  it('rejects published publications missing date/venue and unconfirmed public records', () => {
    const { raw, narratives } = loadSyntheticBase();
    const pubs = raw.publications as Record<string, unknown>[];
    const pub0 = { ...pubs[0] };
    delete pub0.venue;
    pubs[0] = pub0;

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'publications.json',
        recordId: 'publication:xai-paper-2025',
        field: 'venue',
        text: /require a venue/i,
      },
    );

    const { raw: rawUnconfirmed, narratives: narUnconfirmed } =
      loadSyntheticBase();
    const awards = rawUnconfirmed.awards as Record<string, unknown>[];
    awards[0] = { ...awards[0], verification: { state: 'pending' } };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawUnconfirmed, narUnconfirmed, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'awards.json',
        recordId: 'award:best-demo',
        field: 'verification.state',
        text: /confirmed/i,
      },
    );
  });
});

describe('referential integrity, local assets, and narrative joins', () => {
  it('rejects broken entity references and non-interest skills in profile.interestSkillIds', () => {
    const { raw, narratives } = loadSyntheticBase();
    const experience = raw.experience as Record<string, unknown>[];
    experience[0] = {
      ...experience[0],
      skillIds: ['skill:does-not-exist'],
    };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'experience.json',
        recordId: 'experience:current-role',
        field: 'skillIds',
        text: /does not exist/i,
      },
    );

    const { raw: rawInterest, narratives: narInterest } = loadSyntheticBase();
    const profile = rawInterest.profile as Record<string, unknown>;
    profile.interestSkillIds = ['skill:typescript'];

    expectValidationFailure(
      () =>
        validatePortfolioDataset(rawInterest, narInterest, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'profile.json',
        recordId: 'profile:synthetic-owner',
        field: 'interestSkillIds',
        text: /expected "interest"/i,
      },
    );
  });

  it('rejects missing referenced local assets', () => {
    const { raw, narratives } = loadSyntheticBase();
    const profile = raw.profile as Record<string, unknown>;
    profile.resumeAsset = 'missing-resume.pdf';

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          assetRoot: path.join(FIXTURE_ROOT, 'assets'),
          forbidFixtureMarkers: false,
        }),
      {
        file: 'profile.json',
        recordId: 'profile:synthetic-owner',
        field: 'resumeAsset',
        text: /does not exist/i,
      },
    );
  });

  it('rejects orphaned, duplicate, mismatched, and metadata-duplicating narratives', () => {
    const { raw, narratives } = loadSyntheticBase();

    expectValidationFailure(
      () =>
        validatePortfolioDataset(
          raw,
          [
            ...narratives,
            {
              collection: 'projects',
              file: 'projects/orphan.md',
              slug: 'orphan',
              frontmatter: { recordId: 'project:missing-record' },
              body: 'Orphan content.',
            },
          ],
          { forbidFixtureMarkers: false },
        ),
      {
        file: 'projects/orphan.md',
        recordId: 'project:missing-record',
        text: /Orphaned narrative/i,
      },
    );

    expectValidationFailure(
      () =>
        validatePortfolioDataset(
          raw,
          [
            ...narratives,
            {
              collection: 'projects',
              file: 'projects/duplicate.md',
              slug: 'duplicate',
              frontmatter: { recordId: 'project:telemetry-engine' },
              body: 'Duplicate body.',
            },
          ],
          { forbidFixtureMarkers: false },
        ),
      {
        file: 'projects/duplicate.md',
        recordId: 'project:telemetry-engine',
        text: /Duplicate narrative/i,
      },
    );

    expectValidationFailure(
      () =>
        validatePortfolioDataset(
          raw,
          [
            ...narratives,
            {
              collection: 'research',
              file: 'research/wrong-collection.md',
              slug: 'wrong-collection',
              frontmatter: { recordId: 'project:listing-only' },
              body: 'Mismatched collection.',
            },
          ],
          { forbidFixtureMarkers: false },
        ),
      {
        file: 'research/wrong-collection.md',
        text: /Mismatched collection/i,
      },
    );

    const parsedDupFm = parseMarkdownFrontmatter(
      'projects/extra-meta.md',
      '---\nrecordId: project:listing-only\ntitle: Duplicated Title\n---\n\nBody text.',
    );
    expectValidationFailure(
      () =>
        validatePortfolioDataset(
          raw,
          [
            ...narratives,
            {
              collection: 'projects',
              file: 'projects/extra-meta.md',
              slug: 'extra-meta',
              frontmatter: parsedDupFm.frontmatter,
              body: parsedDupFm.body,
            },
          ],
          { forbidFixtureMarkers: false },
        ),
      {
        file: 'projects/extra-meta.md',
        text: /unrecognized/i,
      },
    );
  });

  it('rejects duplicate reference IDs inside a single record array and empty narrative bodies', () => {
    const { raw, narratives } = loadSyntheticBase();
    const projects = raw.projects as Record<string, unknown>[];
    projects[0] = {
      ...projects[0],
      skillIds: ['skill:typescript', 'skill:typescript'],
    };

    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: false,
        }),
      {
        file: 'projects.json',
        recordId: 'project:telemetry-engine',
        field: 'skillIds',
        text: /Duplicate reference/i,
      },
    );

    const { raw: rawEmptyBody, narratives: narEmptyBody } = loadSyntheticBase();
    expectValidationFailure(
      () =>
        validatePortfolioDataset(
          rawEmptyBody,
          [
            ...narEmptyBody,
            {
              collection: 'projects',
              file: 'projects/empty-body.md',
              slug: 'empty-body',
              frontmatter: { recordId: 'project:listing-only' },
              body: '   \n  ',
            },
          ],
          { forbidFixtureMarkers: false },
        ),
      {
        file: 'projects/empty-body.md',
        recordId: 'project:listing-only',
        field: 'body',
        text: /cannot be empty/i,
      },
    );
  });

  it('rejects synthetic fixture markers when production fixture guard is enabled', () => {
    const { raw, narratives } = loadSyntheticBase();
    expectValidationFailure(
      () =>
        validatePortfolioDataset(raw, narratives, {
          forbidFixtureMarkers: true,
        }),
      {
        text: /Synthetic fixture marker detected/i,
      },
    );
  });
});
