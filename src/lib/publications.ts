import type {
  PublicationAuthor,
  PublicationRecord,
  PublicationType,
} from '../types/content.ts';

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  'journal-article': 'Journal Article',
  'conference-paper': 'Conference Paper',
  preprint: 'Preprint',
};

export function getPublicationTypeLabel(type?: PublicationType): string {
  if (!type) return 'Publication';
  return PUBLICATION_TYPE_LABELS[type];
}

export function getPublicationYear(date?: string): string | undefined {
  if (!date) return undefined;
  const match = /^(\d{4})/.exec(date);
  return match ? match[1] : undefined;
}

export function isOwnerAuthor(author: PublicationAuthor): boolean {
  if (author.profileId === 'profile:md-muzahidul-islam') return true;
  return /\bmuzahidul\s+islam\b/i.test(author.name);
}

export function getDoiUrl(doi?: string): string | undefined {
  if (!doi) return undefined;
  return `https://doi.org/${doi}`;
}

export function formatVenueLine(pub: PublicationRecord): string {
  const parts: string[] = [];
  if (pub.venue) parts.push(pub.venue);
  if (pub.volume) {
    parts.push(
      pub.issue ? `Vol. ${pub.volume}(${pub.issue})` : `Vol. ${pub.volume}`,
    );
  }
  if (pub.pages) parts.push(`pp. ${pub.pages}`);
  return parts.join(', ');
}

/**
 * Generates a clean BibTeX citation strictly when verified bibliographic
 * metadata is sufficient (published state with venue, year, and verified DOI).
 * Returns undefined for records with unresolved DOIs or unconfirmed citations.
 */
export function buildBibTeX(pub: PublicationRecord): string | undefined {
  const year = getPublicationYear(pub.date);
  if (pub.publicationState !== 'published' || !pub.venue || !year || !pub.doi) {
    return undefined;
  }

  const isConference = pub.publicationType === 'conference-paper';
  const entryType = isConference ? 'inproceedings' : 'article';
  const citeKey = pub.slug.replace(/[^a-z0-9]/gi, '').slice(0, 24) + year;
  const authors = pub.authors.map((a) => a.name).join(' and ');

  const lines: string[] = [
    `@${entryType}{${citeKey},`,
    `  title = {${pub.title}},`,
    `  author = {${authors}},`,
    isConference
      ? `  booktitle = {${pub.venue}},`
      : `  journal = {${pub.venue}},`,
    `  year = {${year}},`,
  ];

  if (pub.volume) lines.push(`  volume = {${pub.volume}},`);
  if (pub.issue) lines.push(`  number = {${pub.issue}},`);
  if (pub.pages) lines.push(`  pages = {${pub.pages}},`);
  lines.push(`  doi = {${pub.doi}}`);
  lines.push('}');

  return lines.join('\n');
}
