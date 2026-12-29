import type { z } from 'zod';
import type {
  awardSchema,
  certificationSchema,
  contactCollaborationSchema,
  contactDemoOverlaySchema,
  contactIconMarkerSchema,
  contactOverviewSchema,
  credentialsOverviewSchema,
  credentialStatusOverrideSchema,
  credentialTypeSchema,
  educationSchema,
  experienceOverviewSchema,
  experienceRoleTypeSchema,
  experienceSchema,
  labeledLinkSchema,
  mediaAssetSchema,
  membershipSchema,
  narrativeCollectionSchema,
  narrativeFrontmatterSchema,
  portfolioDatasetSchema,
  profileSchema,
  projectArchitectureConnectionSchema,
  projectArchitectureNodeSchema,
  projectArchitectureSchema,
  projectCategoryDefinitionSchema,
  projectIconMarkerSchema,
  projectResultMetricSchema,
  projectResultsSchema,
  projectSchema,
  projectsOverviewSchema,
  projectStageSchema,
  publicationAuthorSchema,
  publicationMetricsSchema,
  publicationSchema,
  publicationStateSchema,
  publicationThumbnailCategorySchema,
  publicationTypeSchema,
  researchArchitectureNodeSchema,
  researchIconMarkerSchema,
  researchInterestAreaSchema,
  researchMethodologyStageSchema,
  researchOverviewSchema,
  researchSchema,
  researchStageSchema,
  siteSchema,
  skillCategorySchema,
  skillSchema,
  socialSchema,
  statusSchema,
  verificationSchema,
  verificationStateSchema,
  visibilitySchema,
  previewDatasetSchema,
  previewModeConfigSchema,
} from '../schemas/index.ts';

// Derived persisted record types (sole source of truth: Zod schemas in src/schemas/).
export type PreviewDataset = z.infer<typeof previewDatasetSchema>;
export type PreviewModeConfig = z.infer<typeof previewModeConfigSchema>;
export type RecordStatus = z.infer<typeof statusSchema>;
export type RecordVisibility = z.infer<typeof visibilitySchema>;
export type VerificationState = z.infer<typeof verificationStateSchema>;
export type Verification = z.infer<typeof verificationSchema>;
export type LabeledLink = z.infer<typeof labeledLinkSchema>;
export type MediaAsset = z.infer<typeof mediaAssetSchema>;

export type SkillCategory = z.infer<typeof skillCategorySchema>;
export type ResearchStage = z.infer<typeof researchStageSchema>;
export type PublicationState = z.infer<typeof publicationStateSchema>;
export type PublicationType = z.infer<typeof publicationTypeSchema>;
export type PublicationThumbnailCategory = z.infer<
  typeof publicationThumbnailCategorySchema
>;
export type PublicationMetrics = z.infer<typeof publicationMetricsSchema>;
export type ProjectStage = z.infer<typeof projectStageSchema>;
export type ProjectIconMarker = z.infer<typeof projectIconMarkerSchema>;
export type ProjectCategoryDefinition = z.infer<
  typeof projectCategoryDefinitionSchema
>;
export type ProjectsOverview = z.infer<typeof projectsOverviewSchema>;
export type ProjectArchitectureNode = z.infer<
  typeof projectArchitectureNodeSchema
>;
export type ProjectArchitectureConnection = z.infer<
  typeof projectArchitectureConnectionSchema
>;
export type ProjectArchitecture = z.infer<typeof projectArchitectureSchema>;
export type ProjectResultMetric = z.infer<typeof projectResultMetricSchema>;
export type ProjectResults = z.infer<typeof projectResultsSchema>;
export type ExperienceRoleType = z.infer<typeof experienceRoleTypeSchema>;
export type ExperienceOverview = z.infer<typeof experienceOverviewSchema>;
export type CredentialStatusOverride = z.infer<
  typeof credentialStatusOverrideSchema
>;
export type CredentialType = z.infer<typeof credentialTypeSchema>;
export type CredentialsOverview = z.infer<typeof credentialsOverviewSchema>;
export type ContactIconMarker = z.infer<typeof contactIconMarkerSchema>;
export type ContactCollaboration = z.infer<typeof contactCollaborationSchema>;
export type ContactOverview = z.infer<typeof contactOverviewSchema>;
export type ContactDemoOverlay = z.infer<typeof contactDemoOverlaySchema>;

export type Profile = z.infer<typeof profileSchema>;
export type SiteConfig = z.infer<typeof siteSchema>;
export type ResearchIconMarker = z.infer<typeof researchIconMarkerSchema>;
export type ResearchInterestArea = z.infer<typeof researchInterestAreaSchema>;
export type ResearchMethodologyStage = z.infer<
  typeof researchMethodologyStageSchema
>;
export type ResearchArchitectureNode = z.infer<
  typeof researchArchitectureNodeSchema
>;
export type ResearchOverview = z.infer<typeof researchOverviewSchema>;
export type EducationRecord = z.infer<typeof educationSchema>;
export type SkillRecord = z.infer<typeof skillSchema>;
export type ResearchRecord = z.infer<typeof researchSchema>;
export type PublicationAuthor = z.infer<typeof publicationAuthorSchema>;
export type PublicationRecord = z.infer<typeof publicationSchema>;
export type ProjectRecord = z.infer<typeof projectSchema>;
export type ExperienceRecord = z.infer<typeof experienceSchema>;
export type CertificationRecord = z.infer<typeof certificationSchema>;
export type AwardRecord = z.infer<typeof awardSchema>;
export type MembershipRecord = z.infer<typeof membershipSchema>;
export type SocialRecord = z.infer<typeof socialSchema>;
export type PortfolioDataset = z.infer<typeof portfolioDatasetSchema>;

export type NarrativeCollection = z.infer<typeof narrativeCollectionSchema>;
export type NarrativeFrontmatter = z.infer<typeof narrativeFrontmatterSchema>;

export type ArrayCollectionName = Exclude<
  keyof PortfolioDataset,
  | 'profile'
  | 'site'
  | 'researchOverview'
  | 'publicationMetrics'
  | 'projectsOverview'
  | 'experienceOverview'
  | 'credentialsOverview'
  | 'contactOverview'
>;

export type CollectionRecordMap = {
  education: EducationRecord;
  skills: SkillRecord;
  research: ResearchRecord;
  publications: PublicationRecord;
  projects: ProjectRecord;
  experience: ExperienceRecord;
  certifications: CertificationRecord;
  awards: AwardRecord;
  memberships: MembershipRecord;
  social: SocialRecord;
};

export type AnyArrayRecord = CollectionRecordMap[ArrayCollectionName];

export type NarrativeRecordMap = {
  research: ResearchRecord;
  publications: PublicationRecord;
  projects: ProjectRecord;
};

// Non-persisted boundary interfaces for validation, narrative joins, and selectors.
export interface ValidationIssue {
  file: string;
  recordId?: string;
  field: string;
  message: string;
  suggestion?: string;
}

export interface RawNarrativeDocument {
  collection: NarrativeCollection;
  file: string;
  slug: string;
  frontmatter: unknown;
  body: string;
}

export interface ValidatedNarrative {
  collection: NarrativeCollection;
  file: string;
  slug: string;
  recordId: string;
  body: string;
}

export interface ValidatedPortfolio {
  dataset: PortfolioDataset;
  narratives: ReadonlyMap<string, ValidatedNarrative>;
}

export interface ExperienceSkillsResult {
  direct: SkillRecord[];
  projectDerived: SkillRecord[];
  all: SkillRecord[];
}

export interface JoinedDetailEntry<
  T extends NarrativeRecordMap[NarrativeCollection],
> {
  record: T;
  narrative: ValidatedNarrative;
  route: string;
}

export interface RelatedRecordsResult {
  skills: SkillRecord[];
  research: ResearchRecord[];
  publications: PublicationRecord[];
  projects: ProjectRecord[];
  experience: ExperienceRecord[];
}
