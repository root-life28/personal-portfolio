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
  slugSchema,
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
  'research-prototype',
  'reference-implementation',
  'archived',
] as const;

export const PROJECT_ICON_MARKERS = [
  'nodes',
  'shield',
  'cloud',
  'chart',
  'chip',
  'layers',
  'lock',
  'database',
  'pulse',
  'bell',
  'cog',
  'cube',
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

/** Learning credentials are kept distinct from proctored industry certification exams. */
export const CREDENTIAL_TYPES = [
  'professional-certificate',
  'specialization',
  'course-certificate',
  'certification-exam',
] as const;

export const MEMBERSHIP_STANDINGS = ['good-standing', 'unconfirmed'] as const;

export const CREDENTIAL_STATUS_OVERRIDES = [
  'active',
  'completed',
  'in-progress',
  'expired',
  'no-expiration',
] as const;

export const CONTACT_ICON_MARKERS = [
  'briefcase',
  'flask',
  'code',
  'message',
  'mail',
  'pin',
  'phone',
  'download',
  'globe',
  'clock',
] as const;

export const skillCategorySchema = z.enum(SKILL_CATEGORIES);
export const researchStageSchema = z.enum(RESEARCH_STAGES);
export const publicationStateSchema = z.enum(PUBLICATION_STATES);
export const publicationTypeSchema = z.enum(PUBLICATION_TYPES);
export const publicationThumbnailCategorySchema = z.enum(
  PUBLICATION_THUMBNAIL_CATEGORIES,
);
export const projectStageSchema = z.enum(PROJECT_STAGES);
export const projectIconMarkerSchema = z.enum(PROJECT_ICON_MARKERS);
export const experienceRoleTypeSchema = z.enum(EXPERIENCE_ROLE_TYPES);
export const credentialStatusOverrideSchema = z.enum(
  CREDENTIAL_STATUS_OVERRIDES,
);
export const credentialTypeSchema = z.enum(CREDENTIAL_TYPES);
export const membershipStandingSchema = z.enum(MEMBERSHIP_STANDINGS);
export const contactIconMarkerSchema = z.enum(CONTACT_ICON_MARKERS);

export const profileSchema = z
  .object({
    id: namespacedIdSchema('profile'),
    name: nonEmptyStringSchema,
    verification: verificationSchema,
    headline: nonEmptyStringSchema.optional(),
    homeSubtitle: nonEmptyStringSchema.optional(),
    aboutHeading: nonEmptyStringSchema.optional(),
    focusAreas: z
      .array(
        z
          .object({
            title: nonEmptyStringSchema,
            description: nonEmptyStringSchema,
            icon: z.enum(['shield', 'layers', 'nodes', 'bars']),
          })
          .strict(),
      )
      .optional(),
    pillars: z
      .array(
        z
          .object({
            title: nonEmptyStringSchema,
            description: nonEmptyStringSchema,
            marker: z.enum(['code', 'research', 'cloud']),
          })
          .strict(),
      )
      .optional(),
    bioSummary: nonEmptyStringSchema.optional(),
    bioParagraphs: z.array(nonEmptyStringSchema).min(1).optional(),
    location: nonEmptyStringSchema.optional(),
    publicEmail: publicEmailSchema.optional(),
    publicPhone: nonEmptyStringSchema.optional(),
    portrait: mediaAssetSchema.optional(),
    interestSkillIds: z.array(namespacedIdSchema('skill')).optional(),
    resumeAsset: localAssetPathSchema.optional(),
    resumeMetadata: z
      .object({
        label: nonEmptyStringSchema.optional(),
        version: nonEmptyStringSchema.optional(),
        updatedAt: partialDateSchema.optional(),
      })
      .strict()
      .optional(),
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

export const projectCategoryDefinitionSchema = z
  .object({
    id: slugSchema,
    label: nonEmptyStringSchema,
    icon: projectIconMarkerSchema.default('layers'),
  })
  .strict();

export const projectsOverviewSchema = z
  .object({
    id: namespacedIdSchema('overview'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict(),
    categories: z
      .array(projectCategoryDefinitionSchema)
      .min(1, 'At least one project category must be configured'),
    featuredSectionHeading: nonEmptyStringSchema.optional(),
    moreSectionHeading: nonEmptyStringSchema.optional(),
  })
  .strict()
  .superRefine((overview, ctx) => {
    const seen = new Set<string>();
    overview.categories.forEach((category, idx) => {
      if (category.id === 'all') {
        ctx.addIssue({
          code: 'custom',
          path: ['categories', idx, 'id'],
          message:
            'Category ID "all" is reserved for the automatic All Projects filter',
        });
      }
      if (seen.has(category.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['categories', idx, 'id'],
          message: `Duplicate project category ID "${category.id}"`,
        });
      }
      seen.add(category.id);
    });
  });

export const projectArchitectureNodeSchema = z
  .object({
    id: slugSchema,
    label: nonEmptyStringSchema,
    sublabel: nonEmptyStringSchema.optional(),
    icon: projectIconMarkerSchema,
  })
  .strict();

export const projectArchitectureConnectionSchema = z
  .object({
    from: slugSchema,
    to: slugSchema,
    label: nonEmptyStringSchema.optional(),
  })
  .strict();

export const projectArchitectureSchema = z
  .object({
    title: nonEmptyStringSchema.optional(),
    framingLabel: nonEmptyStringSchema.optional(),
    pipeline: z.array(projectArchitectureNodeSchema).min(1),
    supportNodes: z.array(projectArchitectureNodeSchema).optional(),
    connections: z.array(projectArchitectureConnectionSchema).optional(),
  })
  .strict()
  .superRefine((arch, ctx) => {
    const nodeIds = new Set<string>();
    const allNodes = [...arch.pipeline, ...(arch.supportNodes ?? [])];
    for (const node of allNodes) {
      if (nodeIds.has(node.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['pipeline'],
          message: `Duplicate architecture node ID "${node.id}"`,
        });
      }
      nodeIds.add(node.id);
    }
    arch.connections?.forEach((conn, idx) => {
      if (!nodeIds.has(conn.from)) {
        ctx.addIssue({
          code: 'custom',
          path: ['connections', idx, 'from'],
          message: `Connection "from" references unknown architecture node "${conn.from}"`,
        });
      }
      if (!nodeIds.has(conn.to)) {
        ctx.addIssue({
          code: 'custom',
          path: ['connections', idx, 'to'],
          message: `Connection "to" references unknown architecture node "${conn.to}"`,
        });
      }
    });
  });

export const projectResultMetricSchema = z
  .object({
    value: nonEmptyStringSchema,
    label: nonEmptyStringSchema,
    sourceUrl: httpsUrlSchema.optional(),
  })
  .strict();

export const projectResultsSchema = z
  .object({
    title: nonEmptyStringSchema.optional(),
    framingLabel: nonEmptyStringSchema.optional(),
    metrics: z.array(projectResultMetricSchema).min(1),
    verifiedAt: partialDateSchema,
    evidence: z
      .array(labeledLinkSchema)
      .min(
        1,
        'Published quantitative results require at least one verified evidence or source reference',
      ),
    note: nonEmptyStringSchema.optional(),
    chartLabel: nonEmptyStringSchema.optional(),
    chartSeries: z.array(z.number()).min(3).max(24).optional(),
    highlightIndex: z.number().int().nonnegative().optional(),
  })
  .strict()
  .superRefine((res, ctx) => {
    if (
      res.highlightIndex !== undefined &&
      (!res.chartSeries || res.highlightIndex >= res.chartSeries.length)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['highlightIndex'],
        message: 'highlightIndex must be within chartSeries bounds',
      });
    }
  });

export const projectSchema = z
  .object({
    ...createRecordEnvelopeShape('project'),
    title: nonEmptyStringSchema,
    summary: nonEmptyStringSchema,
    detailedDescription: nonEmptyStringSchema.optional(),
    stage: projectStageSchema,
    /** Short qualifier shown beside the stage badge, e.g. version or review status. */
    statusNote: nonEmptyStringSchema.optional(),
    categories: z.array(slugSchema).min(1).optional(),
    topics: z.array(nonEmptyStringSchema).min(1).optional(),
    technologies: z.array(nonEmptyStringSchema).min(1).optional(),
    skillIds: z.array(namespacedIdSchema('skill')).optional(),
    researchIds: z.array(namespacedIdSchema('research')).optional(),
    relatedProjects: z
      .array(
        z
          .object({
            projectId: namespacedIdSchema('project'),
            relation: nonEmptyStringSchema,
          })
          .strict(),
      )
      .min(1)
      .optional(),
    relatedPublications: z
      .array(
        z
          .object({
            publicationId: namespacedIdSchema('publication'),
            url: httpsUrlSchema,
            note: nonEmptyStringSchema.optional(),
          })
          .strict(),
      )
      .min(1)
      .optional(),
    repositoryUrl: httpsUrlSchema.optional(),
    demoUrl: httpsUrlSchema.optional(),
    documentationUrl: httpsUrlSchema.optional(),
    thumbnail: mediaAssetSchema.optional(),
    media: z.array(mediaAssetSchema).optional(),
    architecture: projectArchitectureSchema.optional(),
    results: projectResultsSchema.optional(),
    startDate: partialDateSchema.optional(),
    endDate: partialDateSchema.optional(),
    updatedDate: partialDateSchema.optional(),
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
    if (
      record.startDate &&
      record.updatedDate &&
      !isValidDateRange(record.startDate, record.updatedDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['updatedDate'],
        message: `updatedDate (${record.updatedDate}) cannot precede startDate (${record.startDate})`,
      });
    }
  });

export const experienceOverviewSchema = z
  .object({
    id: namespacedIdSchema('overview'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict(),
    sidebarHeading: nonEmptyStringSchema.optional(),
    coreAreasHeading: nonEmptyStringSchema.optional(),
    /** Curated sidebar Core Areas; derived from record technologies if omitted. */
    coreAreas: z
      .array(nonEmptyStringSchema)
      .min(1)
      .refine(
        (items) =>
          new Set(items.map((item) => item.toLowerCase())).size ===
          items.length,
        { message: 'coreAreas must not contain duplicates' },
      )
      .optional(),
    emptyState: z
      .object({
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict()
      .optional(),
  })
  .strict();

export const experienceSchema = z
  .object({
    ...createRecordEnvelopeShape('experience'),
    organization: nonEmptyStringSchema,
    role: nonEmptyStringSchema,
    startDate: partialDateSchema,
    endDate: partialDateSchema.optional(),
    current: z.boolean().optional(),
    displayPeriod: nonEmptyStringSchema.optional(),
    location: nonEmptyStringSchema.optional(),
    roleType: experienceRoleTypeSchema.optional(),
    summary: nonEmptyStringSchema.optional(),
    bullets: z.array(nonEmptyStringSchema).optional(),
    responsibilities: z.array(nonEmptyStringSchema).min(1).optional(),
    achievements: z.array(nonEmptyStringSchema).min(1).optional(),
    technologies: z.array(nonEmptyStringSchema).min(1).optional(),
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

export const credentialsOverviewSchema = z
  .object({
    id: namespacedIdSchema('overview'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict(),
    overviewLabels: z
      .object({
        certifications: nonEmptyStringSchema,
        awards: nonEmptyStringSchema,
        memberships: nonEmptyStringSchema,
        professionalCertificates: nonEmptyStringSchema.optional(),
        specializations: nonEmptyStringSchema.optional(),
        courseCertificates: nonEmptyStringSchema.optional(),
      })
      .strict()
      .optional(),
    sections: z
      .object({
        certificationsHeading: nonEmptyStringSchema,
        awardsHeading: nonEmptyStringSchema,
        membershipsHeading: nonEmptyStringSchema,
        featuredHeading: nonEmptyStringSchema.optional(),
        professionalCertificatesHeading: nonEmptyStringSchema.optional(),
        specializationsHeading: nonEmptyStringSchema.optional(),
        courseCertificatesHeading: nonEmptyStringSchema.optional(),
      })
      .strict()
      .optional(),
    emptyState: z
      .object({
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict()
      .optional(),
  })
  .strict();

export const certificationSchema = z
  .object({
    ...createRecordEnvelopeShape('certification'),
    title: nonEmptyStringSchema,
    /** Omitted type is treated as an industry certification examination. */
    credentialType: credentialTypeSchema.optional(),
    issuer: nonEmptyStringSchema,
    issuerShortName: nonEmptyStringSchema.optional(),
    platform: nonEmptyStringSchema.optional(),
    courseCount: z.number().int().positive().optional(),
    courses: z.array(nonEmptyStringSchema).min(1).optional(),
    issueDate: partialDateSchema,
    expirationDate: partialDateSchema.optional(),
    credentialStatus: credentialStatusOverrideSchema.optional(),
    category: nonEmptyStringSchema.optional(),
    description: nonEmptyStringSchema.optional(),
    logo: mediaAssetSchema.optional(),
    thumbnail: mediaAssetSchema.optional(),
    skills: z.array(nonEmptyStringSchema).min(1).optional(),
    skillIds: z.array(namespacedIdSchema('skill')).optional(),
    credentialUrl: httpsUrlSchema.optional(),
    verificationUrl: httpsUrlSchema.optional(),
    credentialId: nonEmptyStringSchema.optional(),
    credentialIdPublicConsent: z.boolean().optional(),
    sampleNotice: nonEmptyStringSchema.optional(),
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
    if (
      record.courses &&
      record.courseCount !== undefined &&
      record.courses.length !== record.courseCount
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['courseCount'],
        message: `courseCount (${record.courseCount}) must match the number of listed courses (${record.courses.length})`,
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
    category: nonEmptyStringSchema.optional(),
    description: nonEmptyStringSchema.optional(),
    selectionCriteria: nonEmptyStringSchema.optional(),
    image: mediaAssetSchema.optional(),
    evidenceUrl: httpsUrlSchema.optional(),
    sampleNotice: nonEmptyStringSchema.optional(),
  })
  .strict();

export const membershipSchema = z
  .object({
    ...createRecordEnvelopeShape('membership'),
    organization: nonEmptyStringSchema,
    fullName: nonEmptyStringSchema.optional(),
    /** Set for communities inside a larger organization; excluded from the independent count. */
    parentOrganization: nonEmptyStringSchema.optional(),
    section: nonEmptyStringSchema.optional(),
    membershipType: nonEmptyStringSchema,
    startDate: partialDateSchema.optional(),
    endDate: partialDateSchema.optional(),
    certificateYear: z.number().int().min(1900).max(2100).optional(),
    current: z.boolean().optional(),
    standing: membershipStandingSchema.optional(),
    description: nonEmptyStringSchema.optional(),
    logo: mediaAssetSchema.optional(),
    /** Page that verifies this individual membership; never a general organization site. */
    url: httpsUrlSchema.optional(),
    websiteUrl: httpsUrlSchema.optional(),
    membershipInfoUrl: httpsUrlSchema.optional(),
    sampleNotice: nonEmptyStringSchema.optional(),
  })
  .strict()
  .superRefine((record, ctx) => {
    if (!record.startDate && !record.endDate && !record.certificateYear) {
      ctx.addIssue({
        code: 'custom',
        path: ['startDate'],
        message:
          'Provide at least one of startDate, endDate, or certificateYear',
      });
    }
    if (record.current === true && record.endDate !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'current=true prohibits specifying an endDate',
      });
    }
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
        caption: nonEmptyStringSchema.optional(),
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

export const contactCollaborationSchema = z
  .object({
    id: slugSchema,
    title: nonEmptyStringSchema,
    description: nonEmptyStringSchema,
    icon: contactIconMarkerSchema,
    topics: z.array(nonEmptyStringSchema).min(1).optional(),
    order: z.number().int().optional(),
    visible: z.boolean().default(true),
  })
  .strict();

export const contactOverviewSchema = z
  .object({
    primaryProfileId: namespacedIdSchema('social').optional(),
    id: namespacedIdSchema('overview'),
    hero: z
      .object({
        eyebrow: nonEmptyStringSchema,
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
      })
      .strict(),
    sections: z
      .object({
        contactInfoHeading: nonEmptyStringSchema,
        profilesHeading: nonEmptyStringSchema,
        collaborationHeading: nonEmptyStringSchema,
        cvHeading: nonEmptyStringSchema.optional(),
      })
      .strict()
      .optional(),
    availability: z
      .object({
        statusLabel: nonEmptyStringSchema,
        summary: nonEmptyStringSchema,
        responseExpectation: nonEmptyStringSchema.optional(),
        visible: z.boolean().default(true),
      })
      .strict()
      .optional(),
    preferences: z
      .object({
        showEmail: z.boolean().default(true),
        showLocation: z.boolean().default(true),
        showPhone: z.boolean().default(false),
        showSocial: z.boolean().default(true),
        showCv: z.boolean().default(true),
      })
      .strict()
      .optional(),
    collaborations: z
      .array(contactCollaborationSchema)
      .min(1, 'At least one collaboration category must be configured'),
    cta: z
      .object({
        eyebrow: nonEmptyStringSchema.optional(),
        heading: nonEmptyStringSchema,
        description: nonEmptyStringSchema,
        primaryLabel: nonEmptyStringSchema.optional(),
        secondaryLabel: nonEmptyStringSchema.optional(),
        visible: z.boolean().default(true),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((overview, ctx) => {
    const seen = new Set<string>();
    overview.collaborations.forEach((item, idx) => {
      if (seen.has(item.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['collaborations', idx, 'id'],
          message: `Duplicate collaboration category ID "${item.id}"`,
        });
      }
      seen.add(item.id);
    });
  });

export const contactDemoOverlaySchema = z
  .object({
    publicEmail: publicEmailSchema
      .refine(
        (email) =>
          /@(?:example\.(?:com|org|net|invalid)|[a-z0-9-]+\.invalid)$/i.test(
            email,
          ),
        'Demo email must use a reserved RFC 2606 example/invalid domain',
      )
      .optional(),
    location: nonEmptyStringSchema.optional(),
    sampleNotice: nonEmptyStringSchema,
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
    projectsOverview: projectsOverviewSchema,
    experienceOverview: experienceOverviewSchema,
    credentialsOverview: credentialsOverviewSchema,
    contactOverview: contactOverviewSchema,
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
