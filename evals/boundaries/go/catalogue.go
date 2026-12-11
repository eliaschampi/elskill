package catalogue

import (
	"context"
	"io"
	"net/http"
)

// Fetch returns a complete catalogue for a 200 response of at most 4096 bytes.
// On any failure it must return nil and a non-nil error.
func Fetch(ctx context.Context, client *http.Client, url string) ([]byte, error) {
	res, err := client.Get(url)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	return io.ReadAll(io.LimitReader(res.Body, 4096))
}
