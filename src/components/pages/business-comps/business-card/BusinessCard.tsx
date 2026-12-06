import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, MapPin, Star } from "lucide-react";
import styles from "./BusinessCard.module.css";
import { businessInitials, ownerLine, type Business } from "../../../../api/businesses";

interface Props {
  business: Business;
  /** Display label for the business's category. */
  categoryLabel?: string;
}

const BusinessCard = ({ business, categoryLabel }: Props) => {
  const titleId = useId();
  const [logoFailed, setLogoFailed] = useState(false);
  const owner = ownerLine(business.owner);
  const location = business.location?.trim();
  const description = business.description?.trim();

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
      {business.isFeatured && (
        <span className={styles.featured}><Star size={12} aria-hidden="true" /> Featured</span>
      )}
      <div className={styles.body}>
        {business.logo && !logoFailed ? (
          <img
            key={business.logo}
            src={business.logo}
            alt=""
            className={styles.logo}
            loading="lazy"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <span className={`${styles.logo} ${styles.logoPlaceholder}`} aria-hidden="true">
            {businessInitials(business.businessName)}
          </span>
        )}
        {categoryLabel && <p className={styles.category}>{categoryLabel}</p>}
        <h3 id={titleId} className={styles.name}>{business.businessName}</h3>
        {location && (
          <p className={styles.location}>
            <MapPin size={16} aria-hidden="true" /> {location}
          </p>
        )}
        {description && <p className={styles.description}>{description}</p>}
        <div className={styles.footer}>
          {owner && <span className={styles.owner}>{owner}</span>}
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
