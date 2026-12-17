/*
# Add editable Coco Rico logo setting

1. Changes
- Adds `store_settings.logo_url`, which stores either a logo image URL or a small uploaded data image used by the mobile app.
- Recreates `store_settings_public` so customers and the kitchen header can read the logo without exposing the administration password.

2. Security
- Keeps the existing public settings view read-only for browser roles.
- Keeps `admin_password` excluded from the public view and column privileges.

3. Important Notes
- Existing settings and orders are preserved.
- The new public column is appended to the existing view to preserve its column order.
- If no logo is configured, the interface continues using the Coco Rico icon fallback.
*/

ALTER TABLE public.store_settings
ADD COLUMN IF NOT EXISTS logo_url text;

CREATE OR REPLACE VIEW public.store_settings_public
WITH (security_invoker = true)
AS
SELECT id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at, logo_url
FROM public.store_settings;

REVOKE ALL ON public.store_settings_public FROM anon, authenticated;
GRANT SELECT ON public.store_settings_public TO anon, authenticated;

REVOKE SELECT ON public.store_settings FROM anon, authenticated;
GRANT SELECT (id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at, logo_url) ON public.store_settings TO anon, authenticated;
