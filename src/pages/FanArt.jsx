import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useFanart } from '../lib/useFanart.js';

export default function FanArt() {
  const { items, loading } = useFanart();

  // Portal ke body supaya `position: fixed` tidak terpengaruh transform PageTransition.
  const sendButton = createPortal(
    <motion.div
      className="fanart-fab-wrap"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25, duration: 0.35, ease: 'easeOut' }}
    >
      <Link to="/fanart/kirim" className="fanart-fab">
        <span className="fanart-fab-plus" aria-hidden="true">+</span>
        Kirim Fan Art
      </Link>
    </motion.div>,
    document.body
  );

  return (
    <main className="fanart-page">
      <div className="content">
        <motion.header
          className="fanart-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/" className="back-link">← Kembali</Link>
          <div className="fanart-heading-row">
            <h1 className="fanart-title">Fan Art</h1>
          </div>
        </motion.header>

        {loading ? (
          <p className="fanart-empty">Memuat galeri…</p>
        ) : items.length === 0 ? (
          <p className="fanart-empty">Belum ada fan art. Jadi yang pertama!</p>
        ) : (
          <section className="fanart-grid" aria-label="Galeri fan art">
            {items.map((item, index) => (
              <motion.article
                key={item.id}
                className={`fanart-item ${item.wide ? 'fanart-item-wide' : ''}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index, duration: 0.4 }}
              >
                <Link to={`/fanart/${item.id}`} className="fanart-card">
                  <div className="fanart-thumb">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      style={{
                        '--fx': `${item.focus_x ?? 50}%`,
                        '--fy': `${item.focus_y ?? 50}%`,
                        '--zoom': item.zoom ?? 1,
                      }}
                    />
                  </div>
                  <div className="fanart-meta">
                    <h2 className="fanart-card-title">{item.title}</h2>
                    <p className="fanart-card-sender">oleh {item.sender}</p>
                  </div>
                </Link>
              </motion.article>
            ))}
          </section>
        )}
      </div>

      {sendButton}
    </main>
  );
}
