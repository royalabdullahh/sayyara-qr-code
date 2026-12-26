import 'server-only';
import { cache } from 'react';
import { publicClient } from '@/lib/supabase/server';
import { hasSupabase } from '@/lib/env';
import type { BlogPostRow } from '@/lib/supabase/types';

/** Published articles in one language, newest first. */
export const getPosts = cache(async (locale: 'ar' | 'en'): Promise<BlogPostRow[]> => {
  if (!hasSupabase()) return [];
  try {
    const { data, error } = await publicClient()
      .from('blog_posts')
      .select('*')
      .eq('locale', locale)
      .eq('status', 'published')
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []) as BlogPostRow[];
  } catch {
    return [];
  }
});

export const getPost = cache(
  async (locale: 'ar' | 'en', slug: string): Promise<BlogPostRow | null> => {
    if (!hasSupabase()) return null;
    try {
      const { data, error } = await publicClient()
        .from('blog_posts')
        .select('*')
        .eq('locale', locale)
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle()
        .overrideTypes<BlogPostRow | null>();
      if (error) throw error;
      return data ?? null;
    } catch {
      return null;
    }
  },
);
