import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import layout from "../../styles/CommunityPages.module.css";
import ProfileInitials from "../members-page/ProfileInitials";
import styles from "./MemberDetailPage.module.css";
import { deputyDirectors, getMemberById, leadershipMembers } from "../../mockdata/membersData";
import type { MemberProfile } from "../../types";

const MemberDetailPage = ({ deputyProfile = false }: { deputyProfile?: boolean }) => {
  const { id } = useParams<{ id: string }>();
  const member = getMemberById(id || "");
  const directoryPath = deputyProfile ? "/deputy-directors" : "/leadership";
  const directoryLabel = deputyProfile ? "Deputy Directors" : "Alumni Leadership";

  if (!member || (deputyProfile && member.category !== "deputies")) {
    return <div className={layout.page + " " + styles.notFound}>
      <span className={layout.eyebrow}>{directoryLabel}</span>
      <h1>Member not found</h1>
      <p>The profile you are looking for does not exist or has been moved.</p>
      <Link to={directoryPath} className={styles.primaryBtn}>Back to {directoryLabel}</Link>
    </div>;
  }

  if (member.category === "deputies" && !deputyProfile) {
    return <Navigate to={"/deputy-directors/" + member.id} replace />;
  }

  const roster = deputyProfile ? deputyDirectors : leadershipMembers;
  const index = roster.indexOf(member);
  const prev = roster[index - 1];
  const next = roster[index + 1];
  const related = roster
    .filter((item) => item.category === member.category && item.id !== member.id)
    .slice(0, 3);
  const categoryLabel = {
    executive: "National Executive Council",
    directors: "Director",
    deputies: "Deputy Director",
    trustees: "Board of Trustees",
    members: "Member",
  }[member.category];
  const relatedLabel = {
    executive: "Executive Council",
    directors: "directors",
    deputies: "deputy directors",
    trustees: "Board of Trustees",
    members: "community",
  }[member.category];
  const hasTenure = !!member.tenure && member.tenure !== "\u2014";

  return <div className={layout.page}>
    <header className={`${layout.hero} ${styles.profileHero}`} aria-labelledby="profile-name">
      <div className={layout.heroGrid}>
        <div className={layout.heroInner}>
          <Link to={directoryPath} className={styles.backLink}><ArrowLeft size={16} aria-hidden="true" /> {directoryLabel}</Link>
          <span className={layout.eyebrow}>{categoryLabel}</span>
          <h1 id="profile-name">{member.name}</h1>
          <p className={styles.title}>{member.title}</p>
          <p className={styles.profession}>{member.profession}</p>
          <div className={layout.heroActions}>
            <a href="#profile-biography">Read full biography <ArrowDown size={16} aria-hidden="true" /></a>
            <Link to={directoryPath}>{deputyProfile ? "Meet the deputy directors" : "Meet the leadership"}</Link>
          </div>
        </div>
        <figure className={styles.portrait}>
          {member.image ? <img src={member.image} alt={member.name} fetchPriority="high" /> : <ProfileInitials name={member.name} />}
          <figcaption><span>Serving our alumni community</span><strong>{member.title}</strong></figcaption>
        </figure>
      </div>
    </header>

    <div className={styles.summaryWrap}>
      <dl className={styles.summary}>
        <div><dt>Leadership role</dt><dd>{member.title}</dd></div>
        <div><dt>Association</dt><dd>Nigeria Maritime University Alumni Association</dd></div>
        {hasTenure && <div><dt>Term of service</dt><dd>{member.tenure}</dd></div>}
      </dl>
    </div>

    <div className={styles.container}>
      <section id="profile-biography" className={styles.bioSection} aria-labelledby="biography-title">
        <div className={styles.bioIntro}>
          <span className={layout.eyebrow}>01 / Meet the person</span>
          <h2 id="biography-title">A life of service.<br /><em>A story to share.</em></h2>
          <p>{member.shortBio}</p>
        </div>
        <div className={styles.biography}>
          <h3>About {member.name}</h3>
          {member.fullBio.split("\n").filter(paragraph => paragraph.trim()).map((paragraph, index) => <p key={index}>{paragraph.trim()}</p>)}
        </div>
      </section>
    </div>

    {related.length > 0 && <section className={styles.relatedSection} aria-labelledby="related-title">
      <div className={styles.container}>
        <span className={layout.eyebrow}>02 / Leading together</span>
        <div className={styles.relatedHeading}><h2 id="related-title">More from our {relatedLabel}</h2><Link to={directoryPath}>{deputyProfile ? "View all deputies" : "View all members"} <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className={styles.relatedGrid}>{related.map(item => <RelatedCard key={item.id} member={item} directoryPath={directoryPath} />)}</div>
      </div>
    </section>}

    <div className={styles.container}>
      <nav className={styles.nav} aria-label="Member navigation">
        {prev ? <Link to={`${directoryPath}/${prev.id}`} className={styles.navCard}>
          <span className={styles.navLabel}><ArrowLeft size={16} aria-hidden="true" /> Previous profile</span><span className={styles.navName}>{prev.name}</span>
        </Link> : <div />}
        {next ? <Link to={`${directoryPath}/${next.id}`} className={`${styles.navCard} ${styles.navCardRight}`}>
          <span className={styles.navLabel}>Next profile <ArrowRight size={16} aria-hidden="true" /></span><span className={styles.navName}>{next.name}</span>
        </Link> : <div />}
      </nav>
    </div>
  </div>;
};

const RelatedCard = ({ member, directoryPath }: { member: MemberProfile; directoryPath: string }) => <Link to={`${directoryPath}/${member.id}`} className={styles.relatedCard}>
  <div className={styles.relatedPhoto}>{member.image ? <img src={member.image} alt={member.name} loading="lazy" /> : <ProfileInitials name={member.name} />}</div>
  <div className={styles.relatedInfo}><strong>{member.name}</strong><span>{member.title}</span><span className={styles.profileLink}>View profile <ArrowRight size={16} aria-hidden="true" /></span></div>
</Link>;

export default MemberDetailPage;
