import type { ValidationIssue } from '../types/content.ts';

export function formatValidationIssues(
  issues: readonly ValidationIssue[],
): string {
  const header = `Content validation failed with ${issues.length} ${issues.length === 1 ? 'error' : 'errors'}:`;
  const lines = issues.map((issue, index) => {
    const recordPart = issue.recordId ? ` [record: ${issue.recordId}]` : '';
    const fieldPart = issue.field ? ` (${issue.field})` : '';
    const suggestionPart = issue.suggestion
      ? `\n    Fix: ${issue.suggestion}`
      : '';
    return `  ${index + 1}. ${issue.file}${recordPart}${fieldPart}: ${issue.message}${suggestionPart}`;
  });
  return `${header}\n${lines.join('\n')}`;
}

export class ContentValidationError extends Error {
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(formatValidationIssues(issues));
    this.name = 'ContentValidationError';
    this.issues = Object.freeze([...issues]);
  }
}
