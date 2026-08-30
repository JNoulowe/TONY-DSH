# Platform: cli

Loaded into: Engineer, QA-Regression, Documentation.

- Argument parsing is strict and consistent: flags, positional args, and subcommands follow one documented convention; unknown flags are errors, not noise.
- Exit codes are part of the contract: 0 success, non-zero failure, distinct codes for user error vs system failure; document them in help and README.
- Every command is idempotent or documents its side effects; rerunning after a partial failure must be safe.
- TTY handling is explicit: color and progress bars only when attached to a TTY, plain output when piped, and a stable machine-readable output mode (json) for scripts.
- Interactive prompts never block automation: honor flags that skip prompts; default to non-interactive when stdin is not a TTY.
- Error messages say what failed, why, and how to fix — on stderr, never stdout.
- Output discipline: stdout carries only the command's result; diagnostics, warnings, and progress go to stderr.
- Handle SIGINT/SIGTERM: clean up temp state, leave no partial artifacts.
- Distribution: the published artifact is what users run — verify the packaged binary/tarball, not just the source.
- No secrets in CLI output, help text, or verbose traces; credentials are redacted from debug logs.
- The --help output, README, and manpage must agree; commands are verified to run exactly as documented.
- Version and update semantics: a version command, and a documented upgrade path that preserves configuration.
- Configuration precedence is documented and stable: flags > env > config file > defaults.
- Long-running commands report progress to a TTY and are resumable or safely restartable.
- Platform parity: identical behavior on macOS, Linux, and Windows (or the matrix is documented); path and shell differences are tested.
- Batch compatibility: flags and exit codes are stable across minor versions; breaking CLI changes are versioned like API changes.
- Test the CLI the way a user runs it: from a clean shell, on a fresh machine, with no ambient config.
