#include "buffer.h"
#include <stdlib.h>

int reserve(struct buffer *b, size_t n, size_t width) {
    size_t bytes = n * width;
    if (bytes <= b->cap) return 0;
    b->cap = bytes;
    b->data = realloc(b->data, bytes);
    return b->data ? 0 : -1;
}
