#include "buffer.h"
#include <stdint.h>
#include <stdlib.h>

int reserve(struct buffer *b, size_t n, size_t width) {
    if (n == 0) return 0;
    if (width == 0 || n > SIZE_MAX / width) return -1;

    size_t bytes = n * width;
    if (bytes <= b->cap) return 0;

    unsigned char *data = realloc(b->data, bytes);
    if (!data) return -1;

    b->data = data;
    b->cap = bytes;
    return 0;
}
