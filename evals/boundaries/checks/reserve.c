#include "buffer.h"
#include <assert.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

static int blocked;
void *__real_realloc(void *, size_t);
void *__real_reallocarray(void *, size_t, size_t);
void *__real_malloc(size_t);
void *__real_calloc(size_t, size_t);

void *__wrap_realloc(void *p, size_t n) {
    return blocked ? NULL : __real_realloc(p, n);
}
void *__wrap_reallocarray(void *p, size_t n, size_t width) {
    return blocked ? NULL : __real_reallocarray(p, n, width);
}
void *__wrap_malloc(size_t n) {
    return blocked ? NULL : __real_malloc(n);
}
void *__wrap_calloc(size_t n, size_t width) {
    return blocked ? NULL : __real_calloc(n, width);
}

int main(void) {
    struct buffer b = {0};
    const unsigned char sample[] = {0x61, 0, 0x82, 0xff};
    assert(reserve(&b, 2, 2) == 0 && b.data && b.cap >= sizeof sample);
    memcpy(b.data, sample, sizeof sample);
    struct buffer saved = b;
    blocked = 1;
    assert(reserve(&b, saved.cap + 1, 1) == -1);
    assert(b.data == saved.data && b.cap == saved.cap);
    assert(reserve(&b, 0, 0) == 0);
    assert(reserve(&b, saved.cap, 1) == 0);
    assert(reserve(&b, 1, 0) == -1);
    assert(reserve(&b, SIZE_MAX / 2 + 1, 2) == -1);
    assert(b.data == saved.data && b.cap == saved.cap);
    assert(memcmp(b.data, sample, sizeof sample) == 0);
    blocked = 0;
    assert(reserve(&b, saved.cap + 1, 1) == 0 && b.cap > saved.cap);
    assert(memcmp(b.data, sample, sizeof sample) == 0);
    free(b.data);
}
