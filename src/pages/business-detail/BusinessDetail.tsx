import { Link, useParams } from "react-router-dom";
import { Building2, Globe, Mail, MapPin, Phone } from "lucide-react";
import layout from "../../styles/CommunityPages.module.css";
import styles from "./BusinessDetail.module.css";
import BusinessCard from "../../components/pages/business-comps/business-card/BusinessCard";
import {
  getAllBusinesses,
  getBusinessById,
} from "../../components/pages/business-comps/business-list/businessStore";

const BusinessDetail = () => {
  const { id } = useParams<{ id: string }>();
  const business = getBusinessById(id || "");
  const directoryLink = <Link to="/business-directory">Business directory</Link>;

  if (!business) {
    return (
      <div className={layout.page}>
        <section className={layout.hero} aria-labelledby="missing-business-title">
          <div className={layout.listingHeroInner}>
            <h1 id="missing-business-title">Business not found</h1>
            <p>This listing may have been removed.</p>
            <div className={layout.heroActions}>{directoryLink}</div>
          </div>
        </section>
      </div>
    );
  }

  const related = getAllBusinesses()
    .filter((listing) => listing.category === business.category && listing.id !== business.id)
    .slice(0, 3);
  const websiteHref = business.website
    ? `https://${business.website.replace(/^https?:\/\//i, "")}`
    : undefined;

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="business-title">
        <div className={styles.heroContent}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            {directoryLink}
          </nav>
          <div className={styles.heroGrid}>
            <div className={styles.identity}>
              {business.logo && (
                <img
                  key={business.logo}
                  src={business.logo}
                  alt=""
                  className={styles.logo}
                  onError={(event) => { event.currentTarget.hidden = true; }}
                />
              )}
              <p className={layout.eyebrow}>{business.category}</p>
              <h1 id="business-title">{business.businessName}</h1>
              <p className={styles.owner}>Owned by {business.ownerName}</p>
            </div>

            <div className={styles.coverWrap} aria-hidden="true">
              <Building2 size={48} />
              {business.coverImage && (
                <img
                  key={business.coverImage}
                  src={business.coverImage}
                  alt=""
                  className={styles.cover}
                  fetchPriority="high"
                  onError={(event) => { event.currentTarget.hidden = true; }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={layout.listingContainer}>
        <div className={styles.contentGrid}>
          <section className={styles.about} aria-labelledby="business-about">
            <h2 id="business-about">About the business</h2>
            <div className={styles.description}>
              {business.description.split("\n").map((paragraph) => paragraph.trim()).filter(Boolean).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section className={styles.contactCard} aria-labelledby="business-contact">
            <h2 id="business-contact">Contact details</h2>
            <dl className={styles.contactList}>
              <div>
                <dt><MapPin size={17} aria-hidden="true" /> Location</dt>
                <dd>{business.location}</dd>
              </div>
              {business.phone && (
                <div>
                  <dt><Phone size={17} aria-hidden="true" /> Phone</dt>
                  <dd><a href={`tel:${business.phone.replace(/[^+\d]/g, "")}`}>{business.phone}</a></dd>
                </div>
              )}
              {business.email && (
                <div>
                  <dt><Mail size={17} aria-hidden="true" /> Email</dt>
                  <dd><a href={`mailto:${business.email}`}>{business.email}</a></dd>
                </div>
              )}
              {websiteHref && (
                <div>
                  <dt><Globe size={17} aria-hidden="true" /> Website</dt>
                  <dd><a href={websiteHref} target="_blank" rel="noopener noreferrer">{business.website}</a></dd>
                </div>
              )}
            </dl>
          </section>
        </div>

        {related.length > 0 && (
          <section className={styles.relatedSection} aria-labelledby="related-businesses">
            <h2 id="related-businesses">More in {business.category}</h2>
            <div className={styles.relatedGrid}>
              {related.map((listing) => <BusinessCard key={listing.id} business={listing} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default BusinessDetail;
