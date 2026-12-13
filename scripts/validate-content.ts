import {
  ContentValidationError,
  DATA_FILE_MAP,
  getPublicInterests,
  loadPortfolioFromDisk,
} from '../src/lib/index.ts';

try {
  const portfolio = loadPortfolioFromDisk();
  const interests = getPublicInterests(portfolio);
  const fileCount = Object.keys(DATA_FILE_MAP).length;
  console.log(
    `Content validation passed: ${fileCount} JSON files, ${portfolio.narratives.size} narrative(s), ${interests.length} public interest(s).`,
  );
} catch (error) {
  if (error instanceof ContentValidationError) {
    console.error(error.message);
  } else {
    console.error(error);
  }
  process.exit(1);
}
