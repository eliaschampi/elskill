# Go service and I/O boundaries

Check the owning `go.mod`, active `go.work`, build tags and CI targets. Test inside affected modules. For independently published modules, also test with `GOWORK=off` to expose reliance on workspace-only dependencies.

## HTTP and streams

Propagate the caller's context through outbound requests and database calls. Reuse a configured client and transport. With `Client.Do`, handle transport failure and HTTP status separately. Close each returned body on the success path of `Do`, including rejected statuses, before the next loop iteration. Bound reads even for errors.

For a maximum of N bytes, a reader capped at N cannot distinguish exact fit from truncation. When the contract requires rejection, observe one extra byte within a safe bound. Account for bytes returned alongside an error. Distinguish normal EOF from a failed read. If completeness is required, reject a partial response on failure. Test a non-success status with a plausible body and an interrupted success through the public operation.

## Goroutines and checks

For fan-out apply [runtime admission and lifetime](runtime.md). Trace each blocking send, receive and wait after a consumer exits. Only close a channel from a point that knows all sends have stopped. Cancellation signals intent. Observe completion before reusing buffers or releasing capacity.

Use `go test ./...` in the affected module where appropriate. For concurrent changes hold work at a known point, cancel or saturate it, then prove exit and recovery. Run the affected tests with `-race` where supported. A clean race run covers exercised schedules and cannot establish liveness.
