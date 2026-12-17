/*
# Limit public settings view to read-only customer data

1. Changes
- Removes all browser privileges from `store_settings_public` and grants only SELECT.
- Removes table-wide SELECT on `store_settings` for browser roles.
- Grants SELECT only on the public settings columns required by the app, excluding `admin_password`.

2. Security
- Customer and kitchen screens can read public restaurant settings through the dedicated view.
- The administration password is not readable through the browser data API.
- Existing update privileges remain available for the mobile local editor and password change flow.
*/

REVOKE ALL ON public.store_settings_public FROM anon, authenticated;
GRANT SELECT ON public.store_settings_public TO anon, authenticated;

REVOKE SELECT ON public.store_settings FROM anon, authenticated;
GRANT SELECT (id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at) ON public.store_settings TO anon, authenticated;
