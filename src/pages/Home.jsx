import ProfileCard from '../components/ProfileCard.jsx';
import LinkButton from '../components/LinkButton.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { useSiteData } from '../lib/useSiteData.js';
import { sections } from '../data/links.js';

export default function Home() {
  const { profile, links } = useSiteData();
  let globalIndex = 0;

  return (
    <main className="home">
      <div className="content">
        <ProfileCard profile={profile} />

        {sections.map((section) => {
          const items = links.filter(
            (link) => link.section === section.id && link.visible !== false
          );
          if (items.length === 0) return null;

          return (
            <section key={section.id} aria-label={section.title}>
              <h2 className="section-label">{section.title}</h2>
              <nav className="link-list">
                {items.map((link) => (
                  <LinkButton key={link.id} link={link} index={globalIndex++} />
                ))}
              </nav>
            </section>
          );
        })}
      </div>

      <SiteFooter profile={profile} links={links} />
    </main>
  );
}