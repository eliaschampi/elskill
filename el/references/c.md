# C memory and binary boundaries

## Buffer contracts

Trace one value from input through conversion, allocation and use. Distinguish bytes, elements, capacity and initialized length. Include terminator space only for strings. Check signed values before converting to `size_t`. Check each sum and product before computing it. For `count * stride + header` with nonzero stride, require `count <= (SIZE_MAX - header) / stride` in the size type. Where supported, C23 `ckd_mul` and `ckd_add` report overflow. Respect product and allocator limits too. For example, modern glibc rejects allocations above `PTRDIFF_MAX` bytes.

For growth, define zero length separately. Keep the old pointer and capacity until nonzero `realloc` succeeds. Interior pointers can go stale on success. Save offsets or stage aliased input before growth if the API permits it. On failure, check whether the caller can still read, retry and release its original buffer.

## Ownership and ABI

Identify the owner, lifetime and matching release operation on success, partial initialization and error. At an FFI boundary, specify who allocates, retains and frees each object and when callbacks stop. Verify the public header with a real consumer built for the target ABI. A file or wire format needs explicit widths, byte order and lengths independent of native struct padding.

For child processes and pipelines, check [exit status and output](runtime.md#process-and-shell-contracts).

## Proof

Use the project's C dialect, flags and targets. Test zero, exact fit, one over, truncated input and a forced allocation failure where relevant. Exercise overflow checks without attempting huge allocations. Run affected paths with address and undefined-behavior sanitizers when supported, then check the normal optimized build. Report target-specific gaps.
