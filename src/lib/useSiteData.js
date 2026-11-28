import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase.js';
import { profile as fallbackProfile, links as fallbackLinks } from '../data/links.js';

function mapProfile(row) {
  return {
    name: row.name,
    bio: row.bio,
    avatar: row.avatar_url,
    mascot: row.mascot_url,
    banner: row.banner_url,
  };
}

export function useSiteData() {
  const [data, setData] = useState({
    profile: fallbackProfile,
    links: fallbackLinks,
    loading: isSupabaseConfigured,
  });

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    (async () => {
      const [profileRes, linksRes] = await Promise.all([
        supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
        supabase.from('links').select('*').order('sort_order', { ascending: true }),
      ]);
      if (!active) return;

      setData({
        profile: profileRes.data ? mapProfile(profileRes.data) : fallbackProfile,
        links: linksRes.data?.length ? linksRes.data : fallbackLinks,
        loading: false,
      });
    })();

    return () => {
      active = false;
    };
  }, []);

  return data;
}
