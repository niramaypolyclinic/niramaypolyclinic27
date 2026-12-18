/**
 * Checks whether a non-placeholder PostgreSQL connection string is configured.
 * Allows build-time prerendering and unit tests to run cleanly even before
 * production/Supabase credentials are supplied in `.env`.
 */
export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (url.includes("your-project.supabase.co")) return false;
  if (url.includes("your_password")) return false;
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}
