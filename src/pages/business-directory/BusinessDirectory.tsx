import layout from "../../styles/CommunityPages.module.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LogIn, Plus, Search } from "lucide-react";
import styles from "./BusinessDirectory.module.css";
import BusinessCard from "../../components/pages/business-comps/business-card/BusinessCard";
import BusinessRequestForm from "../../components/pages/business-comps/business-request-form/BusinessRequestForm";
import { SPONSORS } from "../../components/pages/business-comps/sponsors/sponsorsData";
import { useAuth } from "../../context/auth/useAuth";
import { toast } from "../../components/toast/toast";
import { retryUnlessClientError } from "../../api/mentorship";
import {
  businessKeys,
  categoryLabel,
  getBusinessCategories,
  listBusinesses,
  type BusinessFilters,
} from "../../api/businesses";

// Partners & Sponsors section is hidden for now; the data stays in sponsorsData.ts.
const SHOW_SPONSORS = false;

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;

const BusinessDirectory = () => {
  const { isAuthenticated, isDemo } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Debounce typing so the search doesn't fire a request per keystroke.
  useEffect(() => {
    const next = searchInput.trim();
    if (next === search) return;
    const id = window.setTimeout(() => {
      setSearch(next);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [searchInput, search]);

  const categories = useQuery({
    queryKey: businessKeys.categories,
    queryFn: getBusinessCategories,
    staleTime: 60 * 60 * 1000,
    retry: retryUnlessClientError,
  });
  const categoryList = categories.data ?? [];

  const filters: BusinessFilters = {
    search: search || undefined,
    category: category === "all" ? undefined : category,
    page,
    limit: PAGE_SIZE,
  };
  const businesses = useQuery({
    queryKey: businessKeys.list(filters),
    queryFn: () => listBusinesses(filters),
    placeholderData: keepPreviousData,
    retry: retryUnlessClientError,
  });

  const items = businesses.data?.items ?? [];
  const pagination = businesses.data?.pagination ?? null;
  const hasFilters = !!search || category !== "all";

  const selectCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("all");
    setPage(1);
  };

  const goToPage = (next: number) => {
    setPage(next);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleRequestClick = () => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/business-directory" } });
      return;
    }
    if (isDemo) {
      toast.error("Listing requests need a registered account. The demo account can't send them.");
      return;
    }
    setShowForm(true);
  };

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="businesses-title">
        <div className={`${layout.heroInner} ${layout.listingHeroInner}`}>
          <h1 id="businesses-title">Business <em>Directory</em></h1>
          <p>
            Discover and support businesses owned by NMU alumni.
          </p>
          <div className={layout.heroActions}>
            <a href="#browse-businesses">Browse businesses</a>
          </div>
        </div>
      </section>

      {/* Sponsors: hidden for now. Set SHOW_SPONSORS to true to bring them back. */}
      {SHOW_SPONSORS && (
        <section className={styles.sponsorsSection} aria-labelledby="sponsors-title">
          <div className={layout.sectionIntro}>
            <h2 id="sponsors-title">Our Partners &amp; Sponsors</h2>
          </div>
          <div className={layout.listingContainer}>
            <div className={styles.sponsorsGrid}>
              {SPONSORS.map((sponsor) => (
                <div key={sponsor.id} className={styles.sponsorCard}>
                  <img src={sponsor.logo} alt={sponsor.name} />
                  <span className={styles.sponsorName}>{sponsor.name}</span>
                  <span className={styles.sponsorTier}>{sponsor.tier} Partner</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Alumni businesses */}
      <div className={layout.listingControls} id="browse-businesses" tabIndex={-1} ref={topRef}>
        <div className={styles.controlsInner}>
          <div className={styles.searchWrap}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="search"
              placeholder="Search businesses…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={styles.searchInput}
              aria-label="Search alumni businesses"
            />
          </div>

          <select
            value={category}
            onChange={(e) => selectCategory(e.target.value)}
            className={styles.select}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categoryList.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={styles.listBtn}
            onClick={handleRequestClick}
          >
            {isAuthenticated
              ? <><Plus size={16} /> Request a listing</>
              : <><LogIn size={16} /> Log in to request a listing</>}
          </button>
        </div>
      </div>

      <section className={styles.section} aria-labelledby="alumni-businesses">
        <div className={layout.listingContainer}>
          <div className={styles.resultsHeader}>
            <h2 className={styles.directoryHeading} id="alumni-businesses">Alumni Businesses</h2>
            <p aria-live="polite">
              {businesses.isSuccess && !businesses.isPlaceholderData && pagination && (
                <>Showing <strong>{items.length}</strong> of {pagination.total} {pagination.total === 1 ? "business" : "businesses"}</>
              )}
            </p>
          </div>

          {businesses.isPending ? (
            <div className={styles.grid} role="status" aria-label="Loading businesses">
              {Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : businesses.isError ? (
            <div className={styles.empty} role="alert">
              <p>We couldn't load the business directory. Please check your connection and try again.</p>
              <button type="button" className={layout.listingAction} onClick={() => void businesses.refetch()}>
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className={styles.empty}>
              {hasFilters ? (
                <>
                  <p>No businesses match your search.</p>
                  <button type="button" className={layout.listingAction} onClick={clearFilters}>
                    Clear filters
                  </button>
                </>
              ) : (
                <p>No businesses are listed yet. Own a business? Request a listing to be featured here.</p>
              )}
            </div>
          ) : (
            <div className={styles.grid} aria-busy={businesses.isPlaceholderData}>
              {items.map((business) => (
                <BusinessCard
                  key={business.id}
                  business={business}
                  categoryLabel={categoryLabel(business.category, categoryList)}
                />
              ))}
            </div>
          )}

          {!businesses.isError && pagination && pagination.pages > 1 && items.length > 0 && (
            <nav className={styles.pager} aria-label="Business directory pages">
              <button
                type="button"
                onClick={() => goToPage(pagination.page - 1)}
                disabled={pagination.page <= 1 || businesses.isPlaceholderData}
              >
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages || businesses.isPlaceholderData}
              >
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </section>

      {showForm && (
        <BusinessRequestForm
          mode={{ type: "new_listing" }}
          categories={categoryList}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
};

const SkeletonCard = () => (
  <div className={styles.skeletonCard} aria-hidden="true">
    <span className={styles.skeletonCover} />
    <span className={styles.skeletonLine} style={{ width: "35%" }} />
    <span className={styles.skeletonLine} style={{ width: "70%", height: "1.1rem" }} />
    <span className={styles.skeletonLine} style={{ width: "50%" }} />
    <span className={styles.skeletonLine} style={{ width: "90%" }} />
    <span className={styles.skeletonLine} style={{ width: "80%" }} />
  </div>
);

export default BusinessDirectory;
