export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Copy it from apps/api/.env.example to apps/api/.env.`,
    );
  }
  return value;
}
