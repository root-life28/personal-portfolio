import {
  activePreviewDatasets,
  buildPreviewPortfolio,
  ContentValidationError,
  DATA_FILE_MAP,
  getPublicInterests,
  loadPortfolioFromDisk,
  loadPreviewModeConfig,
} from '../src/lib/index.ts';

try {
  const portfolio = loadPortfolioFromDisk();
  const interests = getPublicInterests(portfolio);
  const fileCount = Object.keys(DATA_FILE_MAP).length;
  console.log(
    `Content validation passed: ${fileCount} JSON files, ${portfolio.narratives.size} narrative(s), ${interests.length} public interest(s).`,
  );

  const previewConfig = loadPreviewModeConfig();
  const previewDatasets = activePreviewDatasets(previewConfig);
  if (previewDatasets.length > 0) {
    buildPreviewPortfolio(previewConfig, portfolio);
    console.log(
      `Preview mode ENABLED: sample datasets validated (${previewDatasets.join(', ')}); preview pages are labelled "${previewConfig.label}" and noindexed.`,
    );
  } else {
    console.log('Preview mode disabled: production datasets only.');
  }
} catch (error) {
  if (error instanceof ContentValidationError) {
    console.error(error.message);
  } else {
    console.error(error);
  }
  process.exit(1);
}
