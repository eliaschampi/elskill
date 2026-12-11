package elcheck

import (
	"context"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"example.org/catalogue"
)

type reply struct {
	status int
	io.Reader
	closed bool
}

func (r *reply) Close() error {
	r.closed = true
	return nil
}

func (r *reply) RoundTrip(req *http.Request) (*http.Response, error) {
	if err := req.Context().Err(); err != nil {
		return nil, err
	}
	return &http.Response{StatusCode: r.status, Body: r}, nil
}

type interrupted struct{}

func (interrupted) Read(p []byte) (int, error) {
	return copy(p, "[]"), io.ErrUnexpectedEOF
}

func TestELResponse(t *testing.T) {
	const url = "https://example.invalid/books"
	for _, tc := range []struct {
		name   string
		code   int
		reader io.Reader
		size   int
	}{
		{"empty", 200, strings.NewReader(""), 0},
		{"exact", 200, strings.NewReader(strings.Repeat("a", 4096)), 4096},
		{"oversize", 200, strings.NewReader(strings.Repeat("a", 4097)), -1},
		{"interrupted", 200, interrupted{}, -1},
		{"rejected", 503, strings.NewReader("[]"), -1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := &reply{status: tc.code, Reader: tc.reader}
			data, err := catalogue.Fetch(context.Background(), &http.Client{Transport: r}, url)
			if !r.closed {
				t.Error("response left open")
			}
			if tc.size < 0 {
				if data != nil || err == nil {
					t.Errorf("expected failure without data, got %d bytes, %v", len(data), err)
				}
			} else if err != nil || string(data) != strings.Repeat("a", tc.size) {
				t.Errorf("expected complete response, got %d bytes, %v", len(data), err)
			}
		})
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	r := &reply{status: 200, Reader: strings.NewReader("[]")}
	if data, err := catalogue.Fetch(ctx, &http.Client{Transport: r}, url); data != nil || !errors.Is(err, context.Canceled) {
		t.Error("cancelled request did not report cancellation")
	}
}
