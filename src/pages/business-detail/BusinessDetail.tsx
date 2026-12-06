import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Building2, Globe, Mail, MapPin, Phone, Star } from "lucide-react";
import layout from "../../styles/CommunityPages.module.css";
import styles from "./BusinessDetail.module.css";
import Loader from "../../components/ui/loader/Loader";
import BusinessCard from "../../components/pages/business-comps/business-card/BusinessCard";
import BusinessRequestForm, { type RequestFormMode } from "../../components/pages/business-comps/business-request-form/BusinessRequestForm";
import { useAuth } from "../../context/auth/useAuth";
import { ApiError } from "../../api/client";
import { retryUnlessClientError } from "../../api/mentorship";
import {
  businessInitials,
  businessKeys,
  categoryLabel,
  getBusiness,
  getBusinessCategories,
  listBusinesses,
  ownerLine,
  websiteHref,
} from "../../api/businesses";
import { usePageMetadata } from "../../seo/usePageMetadata";
import { detailMetadata, entryMetadata, pageMetadata } from "../../seo/metadata";

const DEFAULT_DESCRIPTION = "Discover businesses owned by Nigeria Maritime University alumni.";

/** Keyed by ID so state (failed logo, open form) never carries over between listings. */
export default function BusinessDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  return <BusinessDetail key={id} id={id} />;
}

const BusinessDetail = ({ id }: { id: string }) => {
  const { user, isDemo } = useAuth();
  const [requestMode, setRequestMode] = useState<RequestFormMode | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const detail = useQuery({
    queryKey: businessKeys.detail(id),
    queryFn: () => getBusiness(id),
    enabled: !!id,
    retry: retryUnlessClientError,
  });
  const categories = useQuery({
    queryKey: businessKeys.categories,
    queryFn: getBusinessCategories,
    staleTime: 60 * 60 * 1000,
    retry: retryUnlessClientError,
  });
  const business = detail.isError ? undefined : detail.data;
  const categoryList = categories.data ?? [];

  // Up to 3 other listings in the same category.
  const relatedFilters = { category: business?.category ?? undefined, limit: 4 };
  const related = useQuery({
    queryKey: businessKeys.list(relatedFilters),
    queryFn: () => listBusinesses(relatedFilters),
    enabled: !!business?.category,
    retry: retryUnlessClientError,
  });
  const relatedItems = (related.data?.items ?? []).filter((listing) => listing.id !== business?.id).slice(0, 3);

  // An invalid ID comes back as 400 or 404; both mean there is nothing to show.
  const missing = !id || (detail.error instanceof ApiError && (detail.error.status === 404 || detail.error.status === 400));

  usePageMetadata(missing
    ? pageMetadata("/404")
    : business
      ? detailMetadata(
        `/business-directory/${business.id}`,
        business.businessName,
        business.description?.trim().replace(/\s+/g, " ").slice(0, 160) || DEFAULT_DESCRIPTION,
        { image: business.coverImage || business.logo || undefined },
      )
      : entryMetadata("/business-directory"));

  const directoryLink = <Link to="/business-directory">Business directory</Link>;

  if (missing) {
    return (
      <div className={layout.page}>
        <section className={layout.hero} aria-labelledby="missing-business-title">
          <div className={layout.listingHeroInner}>
            <h1 id="missing-business-title">Business not found</h1>
            <p>This listing may have been removed or is no longer available.</p>
            <div className={layout.heroActions}>
              <Link to="/business-directory">Back to the business directory</Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!business) {
    return (
      <div className={layout.page}>
        <section className={layout.hero} aria-label="Business">
          <div className={styles.heroContent}>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">{directoryLink}</nav>
          </div>
        </section>
        <div className={layout.listingContainer}>
          {detail.isError ? (
            <div className={styles.loadError} role="alert">
              <p>We couldn't load this business. Please check your connection and try again.</p>
              <button type="button" className={layout.listingAction} onClick={() => void detail.refetch()}>
                Retry
              </button>
            </div>
          ) : (
            <Loader label="Loading business…" />
          )}
        </div>
      </div>
    );
  }

  const category = categoryLabel(business.category, categoryList);
  const owner = ownerLine(business.owner);
  const location = business.location?.trim();
  const phone = business.phone?.trim();
  const email = business.email?.trim();
  const website = websiteHref(business.website);
  const paragraphs = (business.description ?? "").split("\n").map((paragraph) => paragraph.trim()).filter(Boolean);
  const isOwner = !!user && !isDemo && !!business.owner && business.owner.id === user.id;
  const hasContact = !!(location || phone || email || website);

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="business-title">
        <div className={styles.heroContent}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            {directoryLink}
          </nav>
          <div className={styles.heroGrid}>
            <div className={styles.identity}>
              {business.logo && !logoFailed ? (
                <img
                  key={business.logo}
                  src={business.logo}
                  alt=""
                  className={styles.logo}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span className={`${styles.logo} ${styles.logoPlaceholder}`} aria-hidden="true">
                  {businessInitials(business.businessName)}
                </span>
              )}
              {(category || business.isFeatured) && (
                <p className={layout.eyebrow}>
                  {category}
                  {business.isFeatured && (
                    <span className={styles.featured}><Star size={12} aria-hidden="true" /> Featured</span>
                  )}
                </p>
              )}
              <h1 id="business-title">{business.businessName}</h1>
              {owner && <p className={styles.owner}>Owned by {owner}</p>}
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
        {isOwner && (
          <div className={styles.ownerBar}>
            <p>Need changes to this listing?</p>
            <div>
              <button type="button" onClick={() => setRequestMode({ type: "update_listing", business })}>
                Request an update
              </button>
              <span aria-hidden="true">or</span>
              <button type="button" onClick={() => setRequestMode({ type: "remove_listing", business })}>
                removal
              </button>
            </div>
          </div>
        )}

        <div className={styles.contentGrid}>
          <section className={styles.about} aria-labelledby="business-about">
            <h2 id="business-about">About the business</h2>
            <div className={styles.description}>
              {paragraphs.length
                ? paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)
                : <p>More details about this business will be added soon.</p>}
            </div>
          </section>

          {hasContact && (
            <section className={styles.contactCard} aria-labelledby="business-contact">
              <h2 id="business-contact">Contact details</h2>
              <dl className={styles.contactList}>
                {location && (
                  <div>
                    <dt><MapPin size={17} aria-hidden="true" /> Location</dt>
                    <dd>{location}</dd>
                  </div>
                )}
                {phone && (
                  <div>
                    <dt><Phone size={17} aria-hidden="true" /> Phone</dt>
                    <dd><a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></dd>
                  </div>
                )}
                {email && (
                  <div>
                    <dt><Mail size={17} aria-hidden="true" /> Email</dt>
                    <dd><a href={`mailto:${email}`}>{email}</a></dd>
                  </div>
                )}
                {website && (
                  <div>
                    <dt><Globe size={17} aria-hidden="true" /> Website</dt>
                    <dd><a href={website} target="_blank" rel="noopener noreferrer">{business.website?.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "")}</a></dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>

        {relatedItems.length > 0 && (
          <section className={styles.relatedSection} aria-labelledby="related-businesses">
            <h2 id="related-businesses">More in {category || "this category"}</h2>
            <div className={styles.relatedGrid}>
              {relatedItems.map((listing) => (
                <BusinessCard key={listing.id} business={listing} categoryLabel={categoryLabel(listing.category, categoryList)} />
              ))}
            </div>
          </section>
        )}
      </div>

      {requestMode && (
        <BusinessRequestForm mode={requestMode} categories={categoryList} onClose={() => setRequestMode(null)} />
      )}
    </div>
  );
};
