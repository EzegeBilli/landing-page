import layout from "../../styles/CommunityPages.module.css";
import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Briefcase, ChevronLeft, ChevronRight, MapPin, Search } from "lucide-react";
import styles from "./Directory.module.css";
import { DISCIPLINES } from "../../constants/Disciplines";
import { directoryKeys, listDirectory, type AlumniDirectoryEntry, type DirectoryFilters } from "../../api/directory";
import { retryUnlessClientError } from "../../api/mentorship";

type DisciplineFilter = "all" | (typeof DISCIPLINES)[number];

const PAGE_SIZE = 24;
const SEARCH_DEBOUNCE_MS = 400;

const Directory = () => {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [discipline, setDiscipline] = useState<DisciplineFilter>("all");
  const [page, setPage] = useState(1);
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

  const filters: DirectoryFilters = {
    search: search || undefined,
    department: discipline === "all" ? undefined : discipline,
    page,
    limit: PAGE_SIZE,
  };
  const directory = useQuery({
    queryKey: directoryKeys.list(filters),
    queryFn: () => listDirectory(filters),
    placeholderData: keepPreviousData,
    retry: retryUnlessClientError,
  });

  const alumni = directory.data?.items ?? [];
  const pagination = directory.data?.pagination ?? null;
  const hasFilters = !!search || discipline !== "all";

  const selectDiscipline = (value: DisciplineFilter) => {
    setDiscipline(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setDiscipline("all");
    setPage(1);
  };

  const goToPage = (next: number) => {
    setPage(next);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="alumni-title">
        <div className={`${layout.heroInner} ${layout.listingHeroInner}`}>
          <h1 id="alumni-title">Alumni <em>Directory</em></h1>
          <p>
            Search and connect with NMU graduates working across the global
            maritime industry.
          </p>
          <div className={layout.heroActions}>
            <a href="#browse-alumni">Browse alumni</a>
          </div>
        </div>
      </section>

      <div className={layout.listingControls} id="browse-alumni" tabIndex={-1} ref={topRef}>
        <div className={styles.controlsInner}>
          <div className={styles.searchWrap}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="search"
              placeholder="Search by name, role, company, or location…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={styles.searchInput}
              aria-label="Search alumni directory"
            />
          </div>

          <select
            value={discipline}
            onChange={(e) => selectDiscipline(e.target.value)}
            className={styles.select}
            aria-label="Filter by discipline"
          >
            <option value="all">All Disciplines</option>
            {DISCIPLINES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.meta} aria-live="polite">
        {directory.isSuccess && !directory.isPlaceholderData && pagination && (
          <p>
            Showing <strong>{alumni.length}</strong> of {pagination.total}{" "}
            alumni
          </p>
        )}
      </div>

      <section className={styles.section}>
        <div className={layout.listingContainer}>
          {directory.isPending ? (
            <div className={styles.grid} role="status" aria-label="Loading alumni">
              {Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : directory.isError ? (
            <div className={styles.empty} role="alert">
              <p>We couldn't load the alumni directory. Please check your connection and try again.</p>
              <button type="button" onClick={() => void directory.refetch()}>
                Retry
              </button>
            </div>
          ) : alumni.length === 0 ? (
            <div className={styles.empty}>
              {hasFilters ? (
                <>
                  <p>No alumni match your search.</p>
                  <button type="button" onClick={clearFilters}>
                    Clear filters
                  </button>
                </>
              ) : (
                <p>No alumni are listed in the directory yet.</p>
              )}
            </div>
          ) : (
            <div className={styles.grid} aria-busy={directory.isPlaceholderData}>
              {alumni.map((alumnus) => (
                <AlumnusCard key={alumnus.id} alumnus={alumnus} />
              ))}
            </div>
          )}

          {!directory.isError && pagination && pagination.pages > 1 && alumni.length > 0 && (
            <nav className={styles.pager} aria-label="Alumni directory pages">
              <button
                type="button"
                onClick={() => goToPage(pagination.page - 1)}
                disabled={pagination.page <= 1 || directory.isPlaceholderData}
              >
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages || directory.isPlaceholderData}
              >
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((part) => part && !part.endsWith("."))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || name.trim()[0]?.toUpperCase() || "?";

/** Joins only the parts that are present, so no stray separators appear. */
const joinParts = (parts: (string | null | undefined)[], separator: string) =>
  parts.map((part) => part?.trim()).filter(Boolean).join(separator);

const AlumnusCard = ({ alumnus }: { alumnus: AlumniDirectoryEntry }) => {
  const [photoFailed, setPhotoFailed] = useState(false);
  const year = alumnus.graduationYear ? `'${String(alumnus.graduationYear).slice(-2)}` : null;
  const programme = joinParts([alumnus.department, year], " · ");
  const job = joinParts([alumnus.currentRole, alumnus.company], ", ");
  const location = alumnus.location?.trim();

  return (
    <article className={styles.card}>
      <div className={styles.cardHeader}>
        {alumnus.avatarUrl && !photoFailed ? (
          <img
            src={alumnus.avatarUrl}
            alt={alumnus.fullName}
            className={styles.photo}
            loading="lazy"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <span className={styles.initials} aria-hidden="true">{initials(alumnus.fullName)}</span>
        )}
        <div className={styles.cardBody}>
          <h3 className={styles.name}>{alumnus.fullName}</h3>
          {programme && <p className={styles.discipline}>{programme}</p>}
        </div>
      </div>
      {(job || location) && (
        <div className={styles.details}>
          {job && (
            <p className={styles.role}>
              <Briefcase size={15} aria-hidden="true" /> {job}
            </p>
          )}
          {location && (
            <p className={styles.location}>
              <MapPin size={15} aria-hidden="true" /> {location}
            </p>
          )}
        </div>
      )}
    </article>
  );
};

const SkeletonCard = () => (
  <div className={styles.card} aria-hidden="true">
    <div className={styles.cardHeader}>
      <span className={`${styles.photo} ${styles.skeleton}`} />
      <div className={styles.cardBody} style={{ flex: 1 }}>
        <span className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: "75%" }} />
        <span className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: "55%", height: "1.4rem", borderRadius: "999px" }} />
      </div>
    </div>
    <div className={styles.details}>
      <span className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: "85%" }} />
      <span className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: "45%" }} />
    </div>
  </div>
);

export default Directory;
