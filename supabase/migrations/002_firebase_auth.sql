-- =============================================================================
-- SEPARA — Additive Non-Destructive Firebase Auth Metadata Enhancement
-- Optional: Existing data and columns are preserved; nothing is dropped.
-- =============================================================================

ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "firebaseUid" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "User_firebaseUid_key"
  ON public."User"("firebaseUid");
