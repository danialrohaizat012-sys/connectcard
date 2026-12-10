# Connect Card profile rollout

The BinaLab Supabase project is required for the profile and dashboard. Apply `supabase/connect-card-setup.sql` only after checking the target project's table names and grants. The script creates isolated cc_* tables; it does not alter Bina Menu tables. Apply once on a clean target.

Set Vercel environment variables SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (publishable key starting sb_publishable_; never a secret/service role key). Provision pilot users through Supabase Auth and associate each physical serial with the right user ID as administrator. Users cannot self-assign serials or upgrade their plan. Extra is enabled manually by setting cc_profiles.extra on approved pilot profiles. NFC and QR should both point to /c/CC-0001 (replace with the assigned serial).

Before opening public onboarding, add abuse protection for contact submissions, connect card inventory and single-use activation, configure automated billing and reconcile the privacy and purchase policy with the new flow. The existing /extra page is demo-only and stores entries within the browser. Existing /t links continue to use the old handler. The new home page links to the demo and account, not the legacy checkout, because the checkout still requests WhatsApp redirect information.

Verify profile visibility and account isolation with two pilot accounts before distributing cards.
