# Work across runtime boundaries

## Admission and overload

Find the scarce resource and who shares it. A limit of ten per request still permits a thousand calls across a hundred requests. For a shared downstream, account for concurrent requests, replicas, fan-out and retries. Spend the budget before creating tasks or retaining payloads. Bound waiting work as well as active work. At capacity, block a producer that can slow down, reject within the caller's deadline, or durably accept work if the contract promises later delivery.

Hold the downstream busy, then send more work than fits through the real entry point. Record active and waiting counts and the excess caller’s outcome. Separate queue or pool wait from execution when tracing slow requests. Compare tail latency at the same arrival rate and concurrency, then release the downstream and verify recovery.

## Cancellation and lifetime

Give each task an owner that can observe its completion. When one stage stops consuming, upstream stages blocked on sending or acquiring capacity need a path to exit. In Go, a context only helps where a wait observes it. In Rust, a dropped future can leave spawned or blocking work alive. Keep the permit with the work until the resource is free.

A desktop window or Flutter view can disappear while an operation runs. Decide from the operation's contract whether close cancels it or only detaches the view. A view-owned read releases its subscriptions and ignores late results. An accepted background export keeps an owner outside the view so reopening can observe the same job. Exercise close and reopen while completion is held back.

## Process and shell contracts

A successful last pipeline stage can mask a failed producer. Check each stage required for success using the project's shell semantics. A preview that intentionally stops after the first record has a different success condition from a full export. Exercise both before changing a shared pipeline's error handling.

If a command promises to replace a file only on success, stage output on the destination filesystem. Publish after all required stages succeed. Test a producer that emits a valid prefix then fails, with an existing destination. For a supervised child with piped output, drain both streams while it runs and reap it. Define which descendants the application owns on cancellation.
