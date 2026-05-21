import { createBrowserClient } from "@supabase/ssr";

// Using untyped client — types are enforced at the component level via explicit type assertions
// Run `npx supabase gen types` against your project to get generated types
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
