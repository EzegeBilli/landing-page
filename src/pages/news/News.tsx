import layout from "../../styles/CommunityPages.module.css";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowDown, Search } from "lucide-react";
import styles from "./News.module.css";
import NewsCard from "../../components/pages/news-comps/news-card/NewsCard";
import PostImage from "../../components/pages/news-comps/news-card/PostImage";
import { listPosts, postCategories, postDate, postKeys, postPath, type PostCategory, type PostFilters } from "../../api/posts";

const categories = Object.keys(postCategories) as PostCategory[];
const firstPage = { page: 1, limit: 12 };

const News = () => {
  const results = useRef<HTMLElement>(null);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [category, setCategory] = useState<PostCategory>();
  const [page, setPage] = useState(1);
  const [textFilters, setTextFilters] = useState({ search: "", tag: "" });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTextFilters({ search: search.trim(), tag: tag.trim() });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, tag]);

  const waitingForFilters = search.trim() !== textFilters.search || tag.trim() !== textFilters.tag;
  const filters: PostFilters = {
    ...firstPage, page, category,
    search: textFilters.search || undefined,
    tag: textFilters.tag || undefined,
  };
  const featuredQuery = useQuery({
    queryKey: postKeys.list(firstPage),
    queryFn: () => listPosts(firstPage),
  });
  const articles = useQuery({
    queryKey: postKeys.list(filters),
    queryFn: () => listPosts(filters),
    enabled: !waitingForFilters,
  });
  const featured = featuredQuery.data?.posts[0];
  const pagination = articles.data?.pagination;
  const hasFilters = !!(search || tag || category);

  function changePage(nextPage: number) {
    setPage(nextPage);
    results.current?.scrollIntoView({ block: "start" });
  }

  function clearFilters() {
    setSearch("");
    setTag("");
    setTextFilters({ search: "", tag: "" });
    setCategory(undefined);
    setPage(1);
  }

  return (
    <div className={layout.page}>
      <section className={layout.hero} aria-labelledby="news-title">
        <div className={layout.heroGrid}>
          <div className={layout.heroInner}>
            <span className={layout.eyebrow}>News &amp; Blog</span>
            <h1 id="news-title">Our community.<br /><em>Our stories.</em></h1>
            <p>Stories, updates and career milestones from the Nigeria Maritime University Alumni Network.</p>
            <div className={layout.heroActions}><a href="#news-stories">Explore stories <ArrowDown size={16} aria-hidden="true" /></a><Link to="/gallery">View our gallery</Link></div>
          </div>
          {featuredQuery.isPending && <div className={styles.featureSkeleton} role="status" aria-label="Loading featured article" />}
          {featuredQuery.isError && !featured && (hasFilters || page > 1) && <div className={styles.featuredMeta} role="status">
            Featured article unavailable. <button type="button" onClick={() => void featuredQuery.refetch()}>Retry</button>
          </div>}
          {featured && <article className={styles.heroFeature}>
            <Link to={postPath(featured.slug)} className={styles.featureImageLink} tabIndex={-1} aria-hidden="true"><PostImage src={featured.coverImageUrl} eager /></Link>
            <div className={styles.featuredContent}>
              <span className={styles.featuredBadge}>In focus / {postCategories[featured.category]}</span>
              <h2><Link to={postPath(featured.slug)}>{featured.title}</Link></h2>
              {featured.metaDescription && <p>{featured.metaDescription}</p>}
              <div className={styles.featuredMeta}>{featured.author?.fullName && <span>{featured.author.fullName}</span>}{featured.publishedAt && <span>{postDate(featured.publishedAt)}</span>}</div>
            </div>
          </article>}
        </div>
      </section>

      <div className={layout.sectionIntro} id="news-stories">
        <span className={layout.eyebrow}>01 / From the network</span>
        <h2>Stories worth sharing</h2>
        <p>Discover the latest news, alumni achievements and perspectives from our community.</p>
      </div>

      <div className={styles.controls}>
        <div className={styles.controlsInner}>
          <div className={styles.searchWrap}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="search"
              placeholder="Search articles…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className={styles.searchInput}
              aria-label="Search news and blog articles"
            />
          </div>

          <input type="search" className={styles.tagInput} placeholder="Filter by exact tag"
            aria-label="Filter articles by exact tag" value={tag}
            onChange={(e) => { setTag(e.target.value); setPage(1); }} />

          <div className={styles.tabs} role="group" aria-label="Filter articles by category">
            {([undefined, ...categories]).map((key) => (
              <button
                key={key ?? "all"}
                type="button"
                aria-pressed={category === key}
                className={`${styles.tab} ${
                  category === key ? styles.tabActive : ""
                }`}
                onClick={() => { setCategory(key); setPage(1); }}
              >
                {key ? postCategories[key] : "All"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section ref={results} className={styles.section}>
        <div className={styles.container}>
          {articles.isPending || waitingForFilters ? (
            <div className={styles.grid} role="status" aria-label="Loading articles">
              {[1, 2, 3].map((item) => <div key={item} className={styles.cardSkeleton} aria-hidden="true" />)}
            </div>
          ) : articles.isError ? (
            <div className={styles.empty} role="alert">
              <p>Articles could not be loaded.</p>
              <button type="button" onClick={() => void articles.refetch()}>Retry</button>
            </div>
          ) : !articles.data.posts.length ? (
            <div className={styles.empty} role="status">
              <p>{hasFilters ? "No articles match your filters." : "No articles have been published yet."}</p>
              {hasFilters && <button type="button" onClick={clearFilters}>Clear filters</button>}
              {page > 1 && <button type="button" onClick={() => setPage(1)}>Back to first page</button>}
            </div>
          ) : (
            <>
              <div className={styles.grid}>
                {articles.data.posts.map((article) => <NewsCard key={article._id} article={article} />)}
              </div>
              {pagination && pagination.pages > 1 && (
                <nav className={styles.pagination} aria-label="Article pages">
                  <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
                  <span aria-live="polite">Page {pagination.page} of {pagination.pages}</span>
                  <button type="button" disabled={page >= pagination.pages} onClick={() => changePage(page + 1)}>Next</button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default News;
