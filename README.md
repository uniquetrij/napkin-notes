# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Configuration

This application supports different security models for storing note content. You can configure this using environment variables in the `.env` file.

### `ENCRYPTION_STRATEGY`

This variable determines how the content of password-protected notes is stored.

*   **`PASSWORD`** (Default, Recommended): End-to-end encryption. The note content is encrypted using a key derived from the user's password. If the password is forgotten, the content is irrecoverable. This provides the highest level of privacy.
*   **`SERVER_KEY`**: Admin-recoverable encryption. The note content is encrypted using a secret key stored on the server (`SERVER_ENCRYPTION_KEY`). This allows an administrator to potentially recover data if a user forgets their password, but it means the server can technically decrypt user data.
*   **`SIMPLE`**: Base64 obfuscation. The content is not truly encrypted, just encoded in Base64. This prevents casual viewing of the content in the file but offers no real security.

### `SERVER_ENCRYPTION_KEY`

A 64-character hex string (representing 32 bytes) used as the secret encryption key when `ENCRYPTION_STRATEGY` is set to `SERVER_KEY`. This key must be kept secret. A new key can be generated if needed.
