export function buildContentSecurityPolicy(nonce: string) {
  // In development, React uses eval to show where an error came from.
  const development =
    process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${development}`,
    // Radix and the road write styles in the page. Every address below is our own,
    // so a foreign style has nowhere to send what it reads.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
