-- =============================================================================
-- SEPARA — Additive Non-Destructive Referral & Rewards Schema
-- =============================================================================

ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "referralCode" TEXT,
  ADD COLUMN IF NOT EXISTS "referredBy" TEXT,
  ADD COLUMN IF NOT EXISTS "referralCount" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS "User_referralCode_key"
  ON public."User"("referralCode");

CREATE TABLE IF NOT EXISTS public."Referral" (
  "id"             TEXT NOT NULL,
  "referrerUserId" TEXT NOT NULL,
  "referredUserId" TEXT NOT NULL,
  "referredEmail"  TEXT NOT NULL,
  "referralCode"   TEXT NOT NULL,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Referral_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Referral_referrerUserId_fkey"
    FOREIGN KEY ("referrerUserId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Referral_referredUserId_fkey"
    FOREIGN KEY ("referredUserId") REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Referral_referredUserId_key"
  ON public."Referral"("referredUserId");
CREATE INDEX IF NOT EXISTS "Referral_referrerUserId_idx"
  ON public."Referral"("referrerUserId");

ALTER TABLE public."Referral" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner reads own referrals" ON public."Referral";
CREATE POLICY "Owner reads own referrals"
  ON public."Referral" FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."id" = "Referral"."referrerUserId"
      AND (u."supabaseUserId" = auth.uid()::text OR u."id" = auth.uid()::text)
  ));
