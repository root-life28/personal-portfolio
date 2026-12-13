import { z } from 'zod';
import {
  basePathSchema,
  createRecordEnvelopeShape,
  doiSchema,
  httpsOriginSchema,
  httpsUrlSchema,
  isValidDateRange,
  labeledLinkSchema,
  localAssetPathSchema,
  mediaAssetSchema,
  namespacedIdSchema,
  nonEmptyStringSchema,
  partialDateSchema,
  publicEmailSchema,
  verificationSchema,
} from './common.ts';

export const SKILL_CATEGORIES = [
  'interest',
  'language',
  'framework',
  'domain',
  'infrastructure',
  'database',
  'security',
  'tooling',
  'methodology',
] as const;

export const RESEARCH_STAGES = [
  'interest',
  'proposal',
  'ongoing',
  'completed',
] as const;

export const PUBLICATION_STATES = [
  'preprint',
  'submitted',
  'under-review',
  'accepted',
  'published',
] as const;

export const PUBLICATION_TYPES = [
  'journal-article',
  'conference-paper',
  'preprint',
] as const;

export const PUBLICATION_THUMBNAIL_CATEGORIES = [
  'malware',
  'explainable-ai',
  'cybersecurity',
  'cloud-computing',
  'software-performance',
  'predictive-analytics',
  'healthcare-ai',
  'cloud-systems',
  'educational-ml',
] as const;

export const PROJECT_STAGES = [
  'concept',
  'in-progress',
  'active',
  'completed',
  'maintained',
  'archived',
] as const;

export const EXPERIENCE_ROLE_TYPES = [
  'full-time',
  'part-time',
  'contract',
  'internship',
  'research',
  'advisory',
  'volunteer',
] as const;

export const skillCategorySchema = z.enum(SKILL_CATEGORIES);
export const researchStageSchema = z.enum(RESEARCH_STAGES);
export const publicationStateSchema = z.enum(PUBLICATION_STATES);
export const publicationTypeSchema = z.enum(PUBLICATION_TYPES);
export const publicationThumbnailCategorySchema = z.enum(
  PUBLICATION_THUMBNAIL_CATEGORIES,
);
export const projectStageSchema = z.enum(PROJECT_STAGES);
export const experienceRoleTypeSchema = z.enum(EXPERIENCE_ROLE_TYPES);

export const profileSchema = z
  .object({
    id: namespacedIdSchema('profile'),
    name: nonEmptyStringSchema,
    verification: verificationSchema,
    headline: nonEmptyStringSchema.optional(),
    bioSummary: nonEmptyStringSchema.optional(),
    bioParagraphs: z.array(nonEmptyStringSchema).min(1).optional(),
    location: nonEmptyStringSchema.optional(),
    publicEmail: publicEmailSchema.optional(),
    portrait: mediaAssetSchema.optional(),
    interestSkillIds: z.array(namespacedIdSchema('skill')).optional(),
    resumeAsset: localAssetPathSchema.optional(),
  })
  .strict();

export const siteSchema = z
  .object({
    id: namespacedIdSchema('site'),
    siteName: nonEmptyStringSchema,
    locale: z
      .string()
      .regex(
        /^[a-z]{2}(?:-[A-Z]{2})?$/,
        'Locale must be a BCP-47 language tag like "en" or "en-US"',
      ),
    canonicalOrigin: httpsOriginSchema,
    basePath: basePathSchema,
    titleTemplate: nonEmptyStringSchema.refine(
      (value) => value.includes('%s'),
      'Title template must include "%s" placeholder',
    ),
    defaultDescription: nonEmptyStringSchema,
    socialImage: mediaAssetSchema.optional(),
    contactPreferences: z
      .object({
        showEmail: z.boolean(),
        showSocial: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const educationSchema = z
  .object({
    ...createRecordEnvelopeShape('education'),
    institution: nonEmptyStringSchema,
    qualification: nonEmptyStringSchema,
    startDate: partialDateSchema.optional(),
    endDate: partialDateSchema.optional(),
    location: nonEmptyStringSchema.optional(),
    completionStatus: nonEmptyStringSchema.optional(),
    fieldOfStudy: nonEmptyStringSchema.optional(),
    institutionUrl: httpsUrlSchema.optional(),
    distinction: nonEmptyStringSchema.optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (
      record.startDate &&
      record.endDate &&
      !isValidDateRange(record.startDate, record.endDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: `endDate (${record.endDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const skillSchema = z
  .object({
    ...createRecordEnvelopeShape('skill'),
    label: nonEmptyStringSchema,
    category: skillCategorySchema,
    description: nonEmptyStringSchema.optional(),
  })
  .strict();

export const researchSchema = z
  .object({
    ...createRecordEnvelopeShape('research'),
    title: nonEmptyStringSchema,
    summary: nonEmptyStringSchema,
    stage: researchStageSchema,
    directionRole: nonEmptyStringSchema.optional(),
    tags: z.array(nonEmptyStringSchema).min(1).optional(),
    topicSkillIds: z.array(namespacedIdSchema('skill')).optional(),
    publicationIds: z.array(namespacedIdSchema('publication')).optional(),
    evidenceLinks: z.array(labeledLinkSchema).optional(),
    startDate: partialDateSchema.optional(),
    endDate: partialDateSchema.optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (
      record.startDate &&
      record.endDate &&
      !isValidDateRange(record.startDate, record.endDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: `endDate (${record.endDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const publicationAuthorSchema = z
  .object({
    name: nonEmptyStringSchema,
    profileId: namespacedIdSchema('profile').optional(),
    orcid: httpsUrlSchema.optional(),
    url: httpsUrlSchema.optional(),
  })
  .strict();

export const publicationSchema = z
  .object({
    ...createRecordEnvelopeShape('publication'),
    title: nonEmptyStringSchema,
    authors: z
      .array(publicationAuthorSchema)
      .min(1, 'Publication must list at least one author in order'),
    publicationState: publicationStateSchema,
    publicationType: publicationTypeSchema.optional(),
    venue: nonEmptyStringSchema.optional(),
    date: partialDateSchema.optional(),
    volume: nonEmptyStringSchema.optional(),
    issue: nonEmptyStringSchema.optional(),
    pages: nonEmptyStringSchema.optional(),
    doi: doiSchema.optional(),
    externalUrl: httpsUrlSchema.optional(),
    citationCount: z.number().int().nonnegative().optional(),
    topics: z.array(nonEmptyStringSchema).min(1).optional(),
    summary: nonEmptyStringSchema.optional(),
    abstract: nonEmptyStringSchema.optional(),
    thumbnailCategory: publicationThumbnailCategorySchema.optional(),
    relevanceRank: z.number().int().positive().optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (record.publicationState === 'published') {
      if (!record.date) {
        ctx.addIssue({
          code: 'custom',
          path: ['date'],
          message: 'Published publications require a publication date/year',
        });
      }
      if (!record.venue) {
        ctx.addIssue({
          code: 'custom',
          path: ['venue'],
          message:
            'Published publications require a venue or clearly identified publication outlet',
        });
      }
    }
  });

export const projectSchema = z
  .object({
    ...createRecordEnvelopeShape('project'),
    title: nonEmptyStringSchema,
    summary: nonEmptyStringSchema,
    stage: projectStageSchema,
    skillIds: z.array(namespacedIdSchema('skill')).optional(),
    researchIds: z.array(namespacedIdSchema('research')).optional(),
    repositoryUrl: httpsUrlSchema.optional(),
    demoUrl: httpsUrlSchema.optional(),
    media: z.array(mediaAssetSchema).optional(),
    startDate: partialDateSchema.optional(),
    endDate: partialDateSchema.optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (
      record.startDate &&
      record.endDate &&
      !isValidDateRange(record.startDate, record.endDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: `endDate (${record.endDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const experienceSchema = z
  .object({
    ...createRecordEnvelopeShape('experience'),
    organization: nonEmptyStringSchema,
    role: nonEmptyStringSchema,
    startDate: partialDateSchema,
    endDate: partialDateSchema.optional(),
    current: z.boolean().optional(),
    location: nonEmptyStringSchema.optional(),
    roleType: experienceRoleTypeSchema.optional(),
    summary: nonEmptyStringSchema.optional(),
    bullets: z.array(nonEmptyStringSchema).optional(),
    projectIds: z.array(namespacedIdSchema('project')).optional(),
    skillIds: z.array(namespacedIdSchema('skill')).optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (record.current === true && record.endDate !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'current=true prohibits specifying an endDate',
      });
    }
    if (record.endDate && !isValidDateRange(record.startDate, record.endDate)) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: `endDate (${record.endDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const certificationSchema = z
  .object({
    ...createRecordEnvelopeShape('certification'),
    title: nonEmptyStringSchema,
    issuer: nonEmptyStringSchema,
    issueDate: partialDateSchema,
    expirationDate: partialDateSchema.optional(),
    verificationUrl: httpsUrlSchema.optional(),
    credentialId: nonEmptyStringSchema.optional(),
    credentialIdPublicConsent: z.boolean().optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (
      record.expirationDate &&
      !isValidDateRange(record.issueDate, record.expirationDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['expirationDate'],
        message: `expirationDate (${record.expirationDate}) cannot precede issueDate (${record.issueDate})`,
      });
    }
    if (record.credentialId && record.credentialIdPublicConsent !== true) {
      ctx.addIssue({
        code: 'custom',
        path: ['credentialIdPublicConsent'],
        message:
          'credentialId may only be stored when credentialIdPublicConsent is explicitly true',
      });
    }
  });

export const awardSchema = z
  .object({
    ...createRecordEnvelopeShape('award'),
    title: nonEmptyStringSchema,
    awardingOrganization: nonEmptyStringSchema,
    date: partialDateSchema,
    description: nonEmptyStringSchema.optional(),
    evidenceUrl: httpsUrlSchema.optional(),
  })
  .strict();

export const membershipSchema = z
  .object({
    ...createRecordEnvelopeShape('membership'),
    organization: nonEmptyStringSchema,
    membershipType: nonEmptyStringSchema,
    startDate: partialDateSchema,
    endDate: partialDateSchema.optional(),
    current: z.boolean().optional(),
    url: httpsUrlSchema.optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (record.current === true && record.endDate !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'current=true prohibits specifying an endDate',
      });
    }
    if (record.endDate && !isValidDateRange(record.startDate, record.endDate)) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: `endDate (${record.endDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const socialSchema = z
  .object({
    ...createRecordEnvelopeShape('social'),
    platform: nonEmptyStringSchema,
    label: nonEmptyStringSchema,
    url: httpsUrlSchema,
  })
  .strict();

export const RESEARCH_ICON_MARKERS = [
  'shield',
  'cloud',
  'layers',
  'bars',
  'database',
  'cog',
  'flask',
  'chart',
  'cube',
  'nodes',
  'doc',
  'pulse',
  'network',
  'chip',
  'bell',
  'search',
] as const;

export const researchIconMarkerSchema = z.enum(RESEARCH_ICON_MARKERS);

export const researchInterestAreaSchema = z
  .object({
    id: namespacedIdSchema('area'),
    title: nonEmptyStringSchema,
    description: nonEmptyStringSchema,
    icon: researchIconMarkerSchema,
  })
  .strict();

export const researchMethodologyStageSchema = z
  .object({
    stageNumber: z.number().int().positive(),
    title: nonEmptyStringSchema,
    icon: researchIconMarkerSchema,
    points: z.array(nonEmptyStringSchema).min(1),
  })
  .strict();

export const researchArchitectureNodeSchema = z
  .object({
    label: nonEmptyStringSchema,
    icon: researchIconMarkerSchema,
  })
  .strict();

export const researchOverviewSchema = z
  .object({
    id: namespacedIdSchema('overview'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        headline: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
        overviewCtaLabel: nonEmptyStringSchema,
        publicationsCtaLabel: nonEmptyStringSchema,
      })
      .strict(),
    interestsSection: z
      .object({
        title: nonEmptyStringSchema,
        areas: z.array(researchInterestAreaSchema).min(1),
      })
      .strict(),
    methodology: z
      .object({
        title: nonEmptyStringSchema,
        framingLabel: nonEmptyStringSchema,
        stages: z.array(researchMethodologyStageSchema).min(1),
      })
      .strict(),
    directionsSection: z
      .object({
        title: nonEmptyStringSchema,
        framingLabel: nonEmptyStringSchema,
      })
      .strict(),
    architecture: z
      .object({
        title: nonEmptyStringSchema,
        framingLabel: nonEmptyStringSchema,
        inputLayerTitle: nonEmptyStringSchema,
        inputs: z.array(researchArchitectureNodeSchema).min(1),
        pipelineTitle: nonEmptyStringSchema,
        pipelineSteps: z.array(researchArchitectureNodeSchema).min(1),
        outputLayerTitle: nonEmptyStringSchema,
        outputs: z.array(researchArchitectureNodeSchema).min(1),
      })
      .strict(),
  })
  .strict();

export const publicationMetricsSchema = z
  .object({
    id: namespacedIdSchema('metrics'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict(),
    source: nonEmptyStringSchema,
    snapshotDate: partialDateSchema,
    profileUrl: httpsUrlSchema.optional(),
    publicationCount: z.number().int().nonnegative(),
    publicationCountNote: nonEmptyStringSchema.optional(),
    citationCount: z.number().int().nonnegative(),
    hIndex: z.number().int().nonnegative(),
    i10Index: z.number().int().nonnegative(),
  })
  .strict();

export const educationCollectionSchema = z.array(educationSchema);
export const skillsCollectionSchema = z.array(skillSchema);
export const researchCollectionSchema = z.array(researchSchema);
export const publicationsCollectionSchema = z.array(publicationSchema);
export const projectsCollectionSchema = z.array(projectSchema);
export const experienceCollectionSchema = z.array(experienceSchema);
export const certificationsCollectionSchema = z.array(certificationSchema);
export const awardsCollectionSchema = z.array(awardSchema);
export const membershipsCollectionSchema = z.array(membershipSchema);
export const socialCollectionSchema = z.array(socialSchema);

export const portfolioDatasetSchema = z
  .object({
    profile: profileSchema,
    site: siteSchema,
    researchOverview: researchOverviewSchema,
    publicationMetrics: publicationMetricsSchema,
    education: educationCollectionSchema,
    skills: skillsCollectionSchema,
    research: researchCollectionSchema,
    publications: publicationsCollectionSchema,
    projects: projectsCollectionSchema,
    experience: experienceCollectionSchema,
    certifications: certificationsCollectionSchema,
    awards: awardsCollectionSchema,
    memberships: membershipsCollectionSchema,
    social: socialCollectionSchema,
  })
  .strict();
