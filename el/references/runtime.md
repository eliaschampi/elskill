# Work across runtime boundaries

## Admission and overload

Budget at the scarce resource. A limit of ten calls per request allows a thousand across a hundred requests. Count replicas, fan-out and retries. Bound active and waiting work before spawning tasks or retaining payloads. At capacity, slow the producer, reject within the caller's deadline, or persist work promised for later delivery.

Hold the dependency busy. Exceed capacity through the real entry point. Record active and waiting counts, excess callers' outcomes and queue or pool wait separately from execution. Compare tail latency at equal arrival rate and concurrency. Release the dependency and verify recovery.

## Cancellation and lifetime

Each task needs an owner that observes completion. If a consumer exits, upstream stages blocked on sending or acquiring capacity need an exit path. Keep the permit with the work until the resource is free, even if the caller stops waiting.

When a window or Flutter view closes, follow the operation's contract. Release view subscriptions and discard late reads. An accepted background export needs an owner outside the view. Hold completion, close and reopen, then observe the same job.

## Process and shell contracts

Test representative arguments and input from the caller's working directory. Check exit status, stdout, stderr and artifacts separately. Generate into a clean disposable directory, then repeat with existing output for overwrite or restart behavior.

A successful last pipeline stage can mask a failed producer. Check each stage required for success using the project's shell semantics. A preview that intentionally stops after the first record has a different success condition from a full export. Exercise both before changing a shared pipeline's error handling.

If a command promises to replace a file only on success, stage output on the destination filesystem. Publish after all required stages succeed. Test a producer that emits a valid prefix then fails, with an existing destination. For a supervised child with piped output, drain both streams while it runs and reap it. A tool often starts through a launcher script, so ending the direct child leaves the real process running. End its process group, or talk to it over a pipe whose closing ends it. Kill the parent by force, then list what remains.
