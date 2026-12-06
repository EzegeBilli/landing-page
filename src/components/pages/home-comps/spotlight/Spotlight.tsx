import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Quote, Share2, Sparkles, UserRound } from "lucide-react";
import styles from "./Spotlight.module.css";
import { SPOTLIGHTS } from "./spotlightData";
import { shareSpotlight } from "./shareSpotlight";

type Tab = "Alumnus" | "Cadet";

const ROTATE_MS = 2000;
const TABS: Tab[] = ["Alumnus", "Cadet"];

export default function Spotlight() {
  const { hash } = useLocation();
  // Shared links: /#spotlight scrolls here; /#cadet-of-the-month also opens that tab and holds it.
  const linked = TABS.find((key) => `#${SPOTLIGHTS[key].slug}` === hash);
  const [tab, setTab] = useState<Tab>(linked ?? "Cadet");
  const [paused, setPaused] = useState(!!linked);
  const [seenHash, setSeenHash] = useState(hash);
  if (hash !== seenHash) {
    setSeenHash(hash);
    if (linked) {
      setTab(linked);
      setPaused(true);
    }
  }
  const person = SPOTLIGHTS[tab];
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (hash === "#spotlight" || linked) {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [hash, linked]);

  // Switch between the alumnus and cadet every 2 seconds; clicking a tab restarts the timer.
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => {
      setTab((current) => (current === "Alumnus" ? "Cadet" : "Alumnus"));
    }, ROTATE_MS);
    return () => clearTimeout(timer);
  }, [tab, paused]);

  return (
    <section className={styles.section} id="spotlight" ref={sectionRef}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <div className={styles.eyebrow}>
              <Sparkles size={18} />
              Spotlight
            </div>
            <h2 className={styles.heading}>Recognizing Our Own</h2>
          </div>

          <div className={styles.tabs} role="tablist">
            {TABS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`${styles.tab} ${
                  tab === key ? styles.tabActive : ""
                }`}
                onClick={() => setTab(key)}
              >
                {key} of the Month
              </button>
            ))}
          </div>
        </div>

        <div
          className={styles.card}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
        >
          {person.comingSoon ? (
            <>
              <div className={`${styles.imgWrap} ${styles.blank}`} aria-hidden="true">
                <UserRound size={96} strokeWidth={1.25} />
                <span className={styles.badge}>
                  {person.type} of the Month · Coming soon
                </span>
              </div>

              <div className={styles.body}>
                <h3 className={styles.name}>Coming soon</h3>
                <p className={styles.role}>{person.type} of the Month</p>
                <p className={styles.achievement}>
                  Our next {person.type} of the Month will be announced soon. Check back to meet them.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className={styles.imgWrap}>
                {person.photo ? (
                  <img src={person.photo} alt={person.photoAlt || person.name || ""} className={styles.img} />
                ) : (
                  <span className={styles.blank} aria-hidden="true"><UserRound size={96} strokeWidth={1.25} /></span>
                )}
                <span className={styles.badge}>
                  {person.type} of the Month · {person.month}
                </span>
              </div>

              <div className={styles.body}>
                {person.name && <h3 className={styles.name}>{person.name}</h3>}
                {person.role && <p className={styles.role}>{person.role}</p>}
                {person.discipline && <p className={styles.discipline}>{person.discipline}</p>}

                {person.achievement && <p className={styles.achievement}>{person.achievement}</p>}

                {person.quote && (
                  <div className={styles.quoteWrap}>
                    <Quote className={styles.quoteIcon} size={22} />
                    <p className={styles.quote}>{person.quote}</p>
                  </div>
                )}

                <div className={styles.actions}>
                  <Link to={`/spotlight/${person.slug}`} className={styles.readMore}>
                    Read more<span className={styles.srOnly}> about {person.name || `the ${person.type} of the Month`}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <button type="button" className={styles.share} onClick={() => void shareSpotlight(person)}>
                    <Share2 size={16} aria-hidden="true" /> Share
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
