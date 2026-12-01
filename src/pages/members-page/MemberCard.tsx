import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { MemberProfile } from "../../types";
import ProfileInitials from "./ProfileInitials";
import styles from "./MembersPage.module.css";

const MemberCard = ({
  member,
  index,
}: {
  member: MemberProfile;
  index: number;
}) => {
  const categoryLabel =
    member.category === "executive"
      ? "Executive"
      : member.category === "directors"
        ? "Director"
        : member.category === "deputies"
          ? "Deputy Director"
          : "Member";

  return (
    <Link
      to={`/${member.category === "deputies" ? "deputy-directors" : "leadership"}/${member.id}`}
      className={styles.card}
      style={{ "--i": index } as React.CSSProperties}
    >
      <div className={styles.imageWrapper}>
        {member.image ? <img
          src={member.image}
          alt={member.name}
          className={styles.image}
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "/images/placeholder-avatar.png";
          }}
        /> : <ProfileInitials name={member.name} />}
        <span className={styles.cardBadge}>{categoryLabel}</span>
      </div>

      <div className={styles.content}>
        <h3 className={styles.name}>{member.name}</h3>
        <p className={styles.role}>{member.title}</p>
        <p className={styles.profession}>{member.profession}</p>
        <p className={styles.bio}>{member.shortBio}</p>
        <span className={styles.cta}>View full profile <ArrowRight size={16} aria-hidden="true" /></span>
      </div>
    </Link>
  );
};

export default MemberCard;
