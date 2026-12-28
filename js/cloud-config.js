/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Optional Cloud Sync Configuration
 *
 * Fill in your free Supabase project URL and anon (public) key below to enable:
 *   • Real-time sharing across EVERY family member's mobile and laptop
 *   • Instant live updates for uploads, edits, likes, comments, and cover photos
 *   • Permanent protection (DELETE disabled in both the app AND database RLS policies)
 *
 * Leave these empty to run in local browser mode (IndexedDB, no delete).
 * See SUPABASE_SETUP.md for the 3-minute free setup guide.
 */
window.CF_CLOUD_CONFIG = {
  supabaseUrl: "https://yxamjnfaujoxonuwlqco.supabase.co",
  supabaseAnonKey: "sb_publishable_1moZzzWolxBREJI40c2zCw_63034CmX",
  storageBucket: "family-media",
  tableName: "family_media",
  metaTableName: "family_meta",
};
