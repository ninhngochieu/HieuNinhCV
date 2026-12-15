import PortfolioSection from '../components/PortfolioSection';
import { getPortfolioData } from '../data/portfolio';
import { SITE_URL } from '../data/site';
import styles from './page.module.css';
import section from '../components/Portfolio.module.css';

// SEO metadata lives once in layout.tsx (RULES.md §6) — do not redeclare it here.

export default async function Home() {
  const initialData = await getPortfolioData();
  const bio = initialData.bio;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: bio.name,
    jobTitle: bio.title,
    email: `mailto:${bio.email}`,
    url: SITE_URL,
    address: bio.location,
    sameAs: [bio.github, bio.linkedin, bio.facebook].map((v) =>
      v.startsWith('http') ? v : `https://${v}`,
    ),
    knowsAbout: initialData.skills.map((s) => s.name),
  };

  return (
    <div className={`${styles.page ?? ''} ${section.main ?? ''}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className={styles.main}>
        <PortfolioSection initialData={initialData} />

        <footer id="site-footer" className={section.footer}>
          <p>Designed and Developed by Hieu Ninh &copy; {new Date().getFullYear()}</p>
        </footer>
      </main>
    </div>
  );
}
