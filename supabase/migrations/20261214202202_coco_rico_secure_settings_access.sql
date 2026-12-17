/*
# Protect the administration password from public reads

1. Changes
- Adds `store_settings_public`, a view containing only the restaurant settings needed by the customer and kitchen screens.
- Adds `verify_admin_password(text)`, a narrowly scoped RPC that checks the entered password without returning the stored password.

2. Security
- Revokes column-level SELECT access to `store_settings.admin_password` for browser roles.
- Grants browser roles SELECT access to the public settings view.
- Restricts the password verification function to the browser roles that need the intentional password gate and fixes its search path.

3. Important Notes
- This remains a single-location app without user accounts, so the shared kitchen surface is protected by the requested password gate rather than per-user authentication.
- Existing restaurant settings remain unchanged and all customer-facing settings continue to be readable through the view.
*/

CREATE OR REPLACE VIEW public.store_settings_public
WITH (security_invoker = true)
AS
SELECT id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at
FROM public.store_settings;

REVOKE SELECT (admin_password) ON public.store_settings FROM anon, authenticated;
GRANT SELECT ON public.store_settings_public TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_admin_password(p_password text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.store_settings
    WHERE id = 'main' AND admin_password = p_password
  );
$$;

REVOKE EXECUTE ON FUNCTION public.verify_admin_password(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_admin_password(text) TO anon, authenticated;
