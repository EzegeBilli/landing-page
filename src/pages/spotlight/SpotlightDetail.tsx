import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Quote, Share2, UserRound } from "lucide-react";
import layout from "../../styles/CommunityPages.module.css";
import styles from "./SpotlightDetail.module.css";
import NotFound from "../not-found/NotFound";
import { spotlightBySlug } from "../../components/pages/home-comps/spotlight/spotlightData";
import { shareSpotlight } from "../../components/pages/home-comps/spotlight/shareSpotlight";

/** Full page for an Alumnus or Cadet of the Month: /spotlight/<slug>. */
export default function SpotlightDetail() {
  const { slug = "" } = useParams<{ slug: string }>();
  const person = spotlightBySlug(slug);
  if (!person) return <NotFound />;

  const title = `${person.type} of the Month`;
  const paragraphs = (person.story || person.achievement || "").split("\n").map((p) => p.trim()).filter(Boolean);

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="spotlight-title">
        <div className={layout.listingHeroInner}>
          <p className={layout.eyebrow}>{title} · {person.month}</p>
          <h1 id="spotlight-title">{person.name || title}</h1>
        </div>
      </section>

      <div className={layout.listingContainer}>
        <div className={styles.grid}>
          <figure className={styles.photoFrame}>
            {person.photo ? (
              <img src={person.photo} alt={person.photoAlt || person.name || title} className={styles.photo} />
            ) : (
              <span className={styles.blank} aria-hidden="true"><UserRound size={120} strokeWidth={1.25} /></span>
            )}
          </figure>

          <article className={styles.story}>
            <span className={styles.badge}>{title} · {person.month}</span>
            {person.name && <h2>{person.name}</h2>}
            {person.role && <p className={styles.role}>{person.role}</p>}
            {person.discipline && <p className={styles.discipline}>{person.discipline}</p>}

            {paragraphs.map((paragraph, i) => <p key={i} className={styles.text}>{paragraph}</p>)}

            {person.quote && (
              <blockquote className={styles.quote}>
                <Quote size={22} aria-hidden="true" />
                <p>{person.quote}</p>
              </blockquote>
            )}

            <div className={styles.actions}>
              <button type="button" className={styles.share} onClick={() => void shareSpotlight(person)}>
                <Share2 size={16} aria-hidden="true" /> Share this spotlight
              </button>
              <Link to="/#spotlight" className={styles.back}>
                <ArrowLeft size={16} aria-hidden="true" /> Back to Spotlight
              </Link>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
