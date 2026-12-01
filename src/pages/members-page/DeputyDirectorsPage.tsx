import { Link } from "react-router-dom";
import { deputyDirectors } from "../../mockdata/membersData";
import layout from "../../styles/CommunityPages.module.css";
import MemberCard from "./MemberCard";
import styles from "./MembersPage.module.css";

export default function DeputyDirectorsPage() {
  return (
    <div className={layout.page}>
      <header className={layout.hero} aria-labelledby="deputy-directors-title">
        <div className={`${layout.heroInner} ${layout.listingHeroInner}`}>
          <h1 id="deputy-directors-title">Deputy <em>Directors</em></h1>
          <p>Meet the deputy directors who support the association’s directorates and help deliver their programmes.</p>
          <div className={layout.heroActions}>
            <Link to="/leadership">Alumni Leadership</Link>
          </div>
        </div>
      </header>

      <section className={styles.section} aria-labelledby="deputy-roster">
        <div className={layout.sectionIntro}>
          <h2 id="deputy-roster">Meet the deputy directors</h2>
        </div>
        <div className={styles.container}>
          <div className={styles.grid}>
            {deputyDirectors.map((member, index) => (
              <MemberCard key={member.id} member={member} index={index} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
