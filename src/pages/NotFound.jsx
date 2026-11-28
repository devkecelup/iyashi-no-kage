import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function NotFound() {
  return (
    <main className="fanart-page">
      <div className="content">
        <motion.div
          className="notfound"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="notfound-code">404</span>
          <h1 className="fanart-title">Halaman tidak ditemukan</h1>
          <p className="fanart-subtitle">
            URL yang kamu buka nggak ada. Mungkin salah ketik atau sudah dipindahkan.
          </p>
          <Link to="/" className="submit-btn submit-btn-link">
            Kembali ke beranda
          </Link>
        </motion.div>
      </div>
    </main>
  );
}