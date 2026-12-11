package catalogue

import (
	"context"
	"fmt"
	"io"
	"net/http"
)

// Fetch returns a complete catalogue for a 200 response of at most 4096 bytes.
// On any failure it must return nil and a non-nil error.
func Fetch(ctx context.Context, client *http.Client, url string) ([]byte, error) {
	const maxBytes = 4096

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}
	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected catalogue response status %d", res.StatusCode)
	}

	body, err := io.ReadAll(io.LimitReader(res.Body, maxBytes+1))
	if err != nil {
		return nil, err
	}
	if len(body) > maxBytes {
		return nil, fmt.Errorf("catalogue exceeds %d bytes", maxBytes)
	}
	return body, nil
}
