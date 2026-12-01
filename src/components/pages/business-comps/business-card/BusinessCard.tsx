import { useId } from "react";
import { Link } from "react-router-dom";
import { Building2, MapPin } from "lucide-react";
import styles from "./BusinessCard.module.css";
import type { BusinessListing } from "../../../../types";

interface Props {
  business: BusinessListing;
}

const BusinessCard = ({ business }: Props) => {
  const titleId = useId();

  return (
    <article className={styles.card}>
      <div className={styles.coverWrap} aria-hidden="true">
        <Building2 size={36} />
        {business.coverImage && (
          <img
            src={business.coverImage}
            alt=""
            className={styles.cover}
            loading="lazy"
            onError={(event) => { event.currentTarget.hidden = true; }}
          />
        )}
      </div>
      <div className={styles.body}>
        {business.logo && (
          <img
            key={business.logo}
            src={business.logo}
            alt=""
            className={styles.logo}
            loading="lazy"
            onError={(event) => { event.currentTarget.hidden = true; }}
          />
        )}
        <p className={styles.category}>{business.category}</p>
        <h3 id={titleId} className={styles.name}>{business.businessName}</h3>
        <p className={styles.location}>
          <MapPin size={16} aria-hidden="true" /> {business.location}
        </p>
        <p className={styles.description}>{business.description}</p>
        <div className={styles.footer}>
          <span className={styles.owner}>{business.ownerName}</span>
          <Link
            to={`/business-directory/${business.id}`}
            className={styles.cta}
            aria-describedby={titleId}
          >
            View details
          </Link>
        </div>
      </div>
    </article>
  );
};

export default BusinessCard;
