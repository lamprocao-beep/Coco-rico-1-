/*
# Add Coco Rico Community feed and reactions

1. New Tables
- `community_posts`: public photo posts with a title, description, image data and creation timestamp.
- `community_reactions`: one reaction per visitor and post, storing the visitor's local identifier, display name, selected emoji and timestamp.

2. Data Integrity
- Each reaction is linked to a post and is removed automatically if that post is deleted.
- A unique constraint prevents the same local visitor from having duplicate reactions on one post.
- Only the seven approved reaction emojis are accepted.
- Indexes keep the feed and reaction counters fast on mobile.

3. Security
- Customers can read published posts and reactions.
- Customers can add, change and remove their own client-side reaction record through the shared no-account app flow.
- Direct browser writes to community posts are not granted.
- `create_community_post` and `delete_community_post` are password-checked SECURITY DEFINER functions for the existing restaurant password gate.
- Both tables use separate SELECT, INSERT, UPDATE and DELETE RLS policies for the intentional single-location public app.

4. Important Notes
- This app does not use customer accounts, so the browser-generated visitor identifier is the persistence key for a device. It is not an account identity.
- Community images are stored as compressed data URLs, matching the existing logo and alarm upload approach. The frontend limits and compresses files before sending them.
- The migration is idempotent and does not remove existing restaurant, menu or order data.
*/

CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  visitor_id text NOT NULL,
  visitor_name text NOT NULL DEFAULT 'Cliente',
  emoji text NOT NULL CHECK (emoji IN ('❤️', '😍', '🔥', '😋', '👍', '😮', '😂')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_reactions_post_visitor_key UNIQUE (post_id, visitor_id)
);

CREATE INDEX IF NOT EXISTS community_posts_created_at_idx
  ON public.community_posts (created_at DESC);
CREATE INDEX IF NOT EXISTS community_reactions_post_id_idx
  ON public.community_reactions (post_id);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.community_posts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_reactions TO anon, authenticated;

DROP POLICY IF EXISTS "community_posts_select_public" ON public.community_posts;
CREATE POLICY "community_posts_select_public"
ON public.community_posts FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "community_posts_insert_blocked" ON public.community_posts;
CREATE POLICY "community_posts_insert_blocked"
ON public.community_posts FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "community_posts_update_blocked" ON public.community_posts;
CREATE POLICY "community_posts_update_blocked"
ON public.community_posts FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "community_posts_delete_blocked" ON public.community_posts;
CREATE POLICY "community_posts_delete_blocked"
ON public.community_posts FOR DELETE
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "community_reactions_select_public" ON public.community_reactions;
CREATE POLICY "community_reactions_select_public"
ON public.community_reactions FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "community_reactions_insert_public" ON public.community_reactions;
CREATE POLICY "community_reactions_insert_public"
ON public.community_reactions FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "community_reactions_update_public" ON public.community_reactions;
CREATE POLICY "community_reactions_update_public"
ON public.community_reactions FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "community_reactions_delete_public" ON public.community_reactions;
CREATE POLICY "community_reactions_delete_public"
ON public.community_reactions FOR DELETE
TO anon, authenticated
USING (true);

CREATE OR REPLACE FUNCTION public.create_community_post(
  p_password text,
  p_title text,
  p_description text,
  p_image_url text
)
RETURNS public.community_posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_post public.community_posts;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.store_settings
    WHERE id = 'main' AND admin_password = p_password
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF length(trim(coalesce(p_title, ''))) = 0
    OR length(trim(coalesce(p_title, ''))) > 120
    OR length(coalesce(p_description, '')) > 1000
    OR length(trim(coalesce(p_image_url, ''))) = 0
    OR length(p_image_url) > 3000000 THEN
    RAISE EXCEPTION 'Invalid community post';
  END IF;

  INSERT INTO public.community_posts (title, description, image_url)
  VALUES (trim(p_title), coalesce(trim(p_description), ''), p_image_url)
  RETURNING * INTO new_post;

  RETURN new_post;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_community_post(
  p_password text,
  p_post_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.store_settings
    WHERE id = 'main' AND admin_password = p_password
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  DELETE FROM public.community_posts WHERE id = p_post_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count > 0;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_community_post(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_community_post(text, text, text, text) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_community_post(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_community_post(text, uuid) TO anon, authenticated;
