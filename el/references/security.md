# Security

For sign-in, sessions, access, browser output, uploads and secrets. Extend the authentication the project already has (**B35**). Prefer the framework's maintained defense to your own, and take current parameters from the linked guidance.

## Passwords

**B34.** Use a maintained Argon2id library with its own salt and self-describing hash. Measure the cost under the memory and parallelism you allow, off the async executor. Rehash when parameters grow. Answer unknown accounts and wrong passwords alike, verify a dummy hash for the unknown, and count attempts before doing either. [OWASP passwords](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

## Sessions

- Random opaque tokens from a cryptographic source. Store only their digest.
- Cookies are `Secure`, `HttpOnly`, explicit about `SameSite`, and `__Host-` when path and domain allow.
- The server enforces idle and absolute expiry. A new token replaces the old one at sign-in and at any change of privilege. Sign-out, reset, suspension and suspected theft revoke.
- Tokens never appear in URLs, logs, page data or browser storage. [OWASP sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

## Requests from other sites

Cookie sessions need the framework's CSRF defense on every change, with a stated policy for missing headers, trusted origins, subdomains and other clients. Without one, use a maintained token bound to the session, never a field that merely repeats a cookie. `SameSite` and CORS do not replace it. GET changes nothing. [OWASP CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

## Access

- Authorize inside the operation with stored facts, for every entry point (B18, B19). Scope the lookup so another tenant's record does not exist (B22).
- A public link is a secret with one purpose, an expiry and, when it acts, a single use.
- The client's address and identity come from the proxy you run, never from a header anyone can send.
- Test with the wrong role, the wrong tenant, a guessed id, a revoked session and a direct call to the action behind a hidden button.

## Untrusted content

**B36.** Requests, files, provider payloads, fetched pages and model output are input. Parse them before they reach SQL, a shell, a path, an outgoing request or HTML.

- Bind SQL values. Choose identifiers from a list.
- Let templates escape. HTML that must render passes an allowlist sanitizer. Links accept known schemes. [OWASP XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- Outgoing requests to an address someone supplied: resolve it, refuse private ranges, repeat the check on each redirect, limit size and time.
- Uploads: limit size before reading, detect the type from the content, rename, store outside the web root, serve from a separate origin or as a download.
- Redirects and return paths stay inside the site.

## Headers

One owner sets them: a Content Security Policy with nonces or hashes and no `'unsafe-inline'` scripts, `frame-ancestors`, `nosniff`, a referrer policy, and HSTS once every covered host is HTTPS. Start in report-only, fix what it reports, then enforce. [OWASP headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)

## Secrets

**B33.** Keep fewer. Hold the rest in a vault or under a maintained authenticated-encryption API that manages nonces, with keys stored apart, restricted, versioned, rotated and recoverable. Tie the ciphertext to its tenant, record and purpose, and rebuild that context from the authorized record when decrypting. Secrets never enter debug output, logs, errors, fixtures or a bundle sent to the browser. [OWASP storage](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)

## Prove it

Try what must fail: a token after sign-out or expiry, a cross-site post, a script in every text field, a swapped ciphertext, an oversized upload, a burst of sign-ins. Then run the app under its enforced policy, the sign-in callback included. A successful sign-in proves none of this.
