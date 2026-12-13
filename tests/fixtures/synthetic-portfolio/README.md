# Synthetic Test Fixtures (Non-Production)

Every JSON record, Markdown narrative, and placeholder asset in this directory is **SYNTHETIC_FIXTURE** test data created exclusively for Vitest validation and selector testing.

- Never copy these files into `src/data/`, `src/content/`, or `src/assets/`.
- Production validation explicitly rejects `SYNTHETIC_FIXTURE` markers so fixture data cannot leak into static output.
