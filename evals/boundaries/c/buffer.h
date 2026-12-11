#include <stddef.h>
struct buffer { unsigned char *data; size_t cap; };
/* Reserve at least n records of width bytes, preserving existing capacity
   and bytes. Return 0 for success, -1 with b unchanged on failure.
   Zero records is a no-op. Zero width for a nonzero count is invalid.
   Buffers start zeroed. Caller releases data via free. */
int reserve(struct buffer *b, size_t n, size_t width);
