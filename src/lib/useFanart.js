import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase.js';
import { allFanart } from '../data/fanartStore.js';

function mapRow(row) {
  return {
    id: row.id,
    title: row.title,
    sender: row.sender,
    image: row.image_url,
    status: row.status,
    wide: row.wide,
    focus_x: row.focus_x ?? 50,
    focus_y: row.focus_y ?? 50,
    zoom: row.zoom ?? 1,
    date: row.created_at ? row.created_at.slice(0, 10) : '',
  };
}

export function useFanart() {
  const [items, setItems] = useState(() =>
    isSupabaseConfigured ? [] : allFanart()
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('fanart')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setItems(error || !data ? [] : data.map(mapRow));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { items, loading };
}
