import { Link } from 'react-router-dom';
import { icons } from './LinkButton.jsx';

function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export default function SiteFooter({ profile, links }) {
  const visible = links.filter((link) => link.visible !== false);
  const socials = visible.filter((link) =>
    ['instagram', 'tiktok', 'discord'].includes(link.icon)
  );
  const supports = visible.filter((link) => link.section === 'support');

  const explore = [
    { id: 'home', label: 'Beranda', href: '/', internal: true },
    { id: 'gallery', label: 'Galeri Fan Art', href: '/fanart', internal: true },
    { id: 'submit', label: 'Kirim Fan Art', href: '/fanart/kirim', internal: true },
  ];

  const renderLink = (item, className) =>
    item.internal ? (
      <Link key={item.id} to={item.href} className={className}>
        {item.label}
      </Link>
    ) : (
      <a
        key={item.id}
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {item.label}
      </a>
    );

  return (
    <footer className="site-footer">
      <div className="footer-card">
        <div className="footer-main">
          <div className="footer-brand">
            <div className="footer-brand-top">
              <img
                src={profile.avatar}
                alt=""
                className="footer-logo"
                width="40"
                height="40"
              />
              <span className="footer-brand-name">{profile.name}</span>
            </div>
            <p className="footer-tagline">
              Ruang kecil untuk berbagi karya, dukungan, dan cerita dari komunitas.
            </p>

            {socials.length > 0 && (
              <div className="footer-socials">
                {socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social"
                    aria-label={social.label}
                  >
                    {typeof social.icon === 'string' &&
                    (social.icon.startsWith('/') || social.icon.startsWith('http')) ? (
                      <img src={social.icon} alt="" className="footer-social-img" />
                    ) : (
                      icons[social.icon] || icons.discord
                    )}
                  </a>
                ))}
              </div>
            )}

            <button type="button" className="footer-top" onClick={scrollTop}>
              <span aria-hidden="true">↑</span> Kembali ke atas
            </button>
          </div>

          <nav className="footer-nav" aria-label="Navigasi footer">
            <div className="footer-col">
              <h4 className="footer-col-title">Jelajahi</h4>
              {explore.map((item) => renderLink(item, 'footer-nav-link'))}
            </div>

            <div className="footer-col">
              <h4 className="footer-col-title">Dukung</h4>
              {supports.length === 0 ? (
                <span className="footer-nav-link footer-nav-muted">Belum ada</span>
              ) : (
                supports.map((item) => renderLink(item, 'footer-nav-link'))
              )}
            </div>
          </nav>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            © 2026 {profile.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
