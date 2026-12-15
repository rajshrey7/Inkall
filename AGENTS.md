# Inkall development

Use main for phase releases and dev for integration. Create each task branch from dev using its exact name in docs/TASKS.md. Use a fix/<issue-name> branch for a bug fix.
Work on one task at a time. Meet the acceptance criteria, run typecheck, lint and tests, tick the task and commit the changes together using a Conventional Commit. Merge into dev with --no-ff, then delete the task branch. Merge dev into main and tag at phase end (v0.1.0 or v0.2.0).
Keep route files thin. Use hooks, services and repositories in that order. Put native or swappable capabilities behind typed interfaces in docs/CONTRACTS.md. Return Result<T, AppError> from services. Unit-test pure logic. Keep files under 250 lines and functions under 40 lines.
Allow network access only for model downloads and explicitly confirmed cloud requests per docs/CLOUD.md. Keep all other notes on device. Never commit model weights, secrets, dependencies or build output.
