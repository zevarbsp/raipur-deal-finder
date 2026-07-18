import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

export const listBlogPosts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        category: z.string().trim().max(60).optional(),
        tag: z.string().trim().max(60).optional(),
        limit: z.number().int().min(1).max(50).optional(),
      })
      .parse(data ?? {}),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    let q = supabase
      .from("blog_posts")
      .select(
        "id, slug, title, excerpt, cover_image_url, author_name, category, tags, published_at",
      )
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(data.limit ?? 30);
    if (data.category) q = q.eq("category", data.category);
    if (data.tag) q = q.contains("tags", [data.tag]);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getBlogPostBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ slug: z.string().trim().min(1).max(120) }).parse(data),
  )
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: post, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!post) return null;

    const { data: related } = await supabase
      .from("blog_posts")
      .select("slug, title, excerpt, cover_image_url, published_at")
      .eq("is_published", true)
      .eq("category", post.category ?? "")
      .neq("slug", post.slug)
      .limit(3);

    return { post, related: related ?? [] };
  });