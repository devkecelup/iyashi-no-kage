import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { allFanart } from '../data/fanartStore.js';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

function mapRow(row) {
  return {
    id: row.id,
    title: row.title,
    sender: row.sender,
    image: row.image_url,
    date: row.created_at ? row.created_at.slice(0, 10) : '',
  };
}

export default function FanArtDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(() =>
    isSupabaseConfigured ? null : allFanart().find((f) => f.id === id) || null
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase
      .from('fanart')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setItem(data ? mapRow(data) : null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="fanart-page">
        <div className="content">
          <Link to="/fanart" className="back-link">← Kembali</Link>
          <p className="fanart-empty">Memuat karya…</p>
        </div>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="fanart-page">
        <div className="content">
          <Link to="/fanart" className="back-link">← Kembali</Link>
          <p className="fanart-empty">Karya tidak ditemukan.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="fanart-page">
      <div className="content">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/fanart" className="back-link">← Kembali ke galeri</Link>
          <article className="fanart-detail">
            <div className="fanart-detail-media">
              <img src={item.image} alt={item.title} />
            </div>
            <div className="fanart-detail-meta">
              <h1 className="fanart-detail-title">{item.title}</h1>
              <p className="fanart-detail-sender">Pengirim: {item.sender}</p>
              <p className="fanart-detail-date">{item.date}</p>
            </div>
          </article>
        </motion.div>
      </div>
    </main>
  );
}
