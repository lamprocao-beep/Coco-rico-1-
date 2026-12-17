/*
# Custom alarm sound and new Shawarmas category

1. Changes
- Adds `store_settings.alarm_audio_url` (text): stores either an audio URL or a small uploaded data-audio file chosen by the owner to replace the default ding-dong alarm for new orders.
- Adds a new menu category "Shawarmas" with a stable fixed id (`10000000-0000-0000-0000-000000000007`, sort_order 7) and its 7 products with placeholder prices the owner can edit later from the admin panel:
  - Shawarma de pollo S/ 10
  - Shawarma de carne mixto S/ 12
  - Falafel S/ 10
  - Shawarma al plato pollo S/ 15
  - Shawarma al plato carne S/ 16
  - Shawarma al plato mixto S/ 17
  - Shawarma al plato especial de la casa S/ 18
- Recreates `store_settings_public` so the browser can read the new column without exposing the administration password.

2. Security
- No policy changes: existing row level security and policies remain.
- The new public column is APPENDED at the end of the existing view column list (PostgreSQL cannot insert columns mid-view) and to the column-level SELECT grant on `store_settings`, keeping `admin_password` excluded.

3. Important Notes
- Idempotent: safe to re-run; existing settings, orders and menu rows are preserved.
- If no custom alarm is configured, the app keeps using the default ding-dong tones.
*/

ALTER TABLE public.store_settings
ADD COLUMN IF NOT EXISTS alarm_audio_url text;

CREATE OR REPLACE VIEW public.store_settings_public
WITH (security_invoker = true)
AS
SELECT id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at, logo_url, alarm_audio_url
FROM public.store_settings;

REVOKE ALL ON public.store_settings_public FROM anon, authenticated;
GRANT SELECT ON public.store_settings_public TO anon, authenticated;

REVOKE SELECT ON public.store_settings FROM anon, authenticated;
GRANT SELECT (id, name, slogan, address, whatsapp, opening_time, closing_time, delivery_fee, minimum_order, table_count, manual_open, updated_at, logo_url, alarm_audio_url) ON public.store_settings TO anon, authenticated;

INSERT INTO public.categories (id, name, sort_order, is_visible) VALUES
('10000000-0000-0000-0000-000000000007', 'Shawarmas', 7, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, category_id, name, price, description) VALUES
('20000000-0000-0000-0000-000000000101', '10000000-0000-0000-0000-000000000007', 'Shawarma de pollo', 10, 'Shawarma de pollo en pan recién preparado.'),
('20000000-0000-0000-0000-000000000102', '10000000-0000-0000-0000-000000000007', 'Shawarma de carne mixto', 12, 'Shawarma mixto de carne con todos sus acompañamientos.'),
('20000000-0000-0000-0000-000000000103', '10000000-0000-0000-0000-000000000007', 'Falafel', 10, 'Shawarma de falafel crocante con salsa de la casa.'),
('20000000-0000-0000-0000-000000000104', '10000000-0000-0000-0000-000000000007', 'Shawarma al plato pollo', 15, 'Porción de shawarma de pollo servida al plato.'),
('20000000-0000-0000-0000-000000000105', '10000000-0000-0000-0000-000000000007', 'Shawarma al plato carne', 16, 'Porción de shawarma de carne servida al plato.'),
('20000000-0000-0000-0000-000000000106', '10000000-0000-0000-0000-000000000007', 'Shawarma al plato mixto', 17, 'Porción de shawarma mixto servida al plato.'),
('20000000-0000-0000-0000-000000000107', '10000000-0000-0000-0000-000000000007', 'Shawarma al plato especial de la casa', 18, 'Nuestro shawarma al plato con todo lo especial de Coco Rico.')
ON CONFLICT (id) DO NOTHING;
