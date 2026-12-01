import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Clock, Share2 } from "lucide-react";
import { ApiError } from "../../api/client";
import { getPost, listPosts, postCategories, postDate, postKeys, postPath } from "../../api/posts";
import PostImage from "../../components/pages/news-comps/news-card/PostImage";
import { parseArticleBody } from "./articleBody";
import { usePageMetadata } from "../../seo/usePageMetadata";
import { detailMetadata, entryMetadata, pageMetadata, siteOrigin } from "../../seo/metadata";
import styles from "./NewsDetail.module.css";

function ShareArticle({ title, slug }: { title: string; slug: string }) {
  const [feedback, setFeedback] = useState<"copied" | "manual">();
  const url = new URL(postPath(slug), siteOrigin).href;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setFeedback("manual");
    }
  }

  return (
    <div className={styles.share}>
      <button type="button" onClick={() => void share()}><Share2 size={16} /> Share article</button>
      {feedback === "copied" && <span role="status">Link copied.</span>}
      {feedback === "manual" && (
        <input aria-label="Article link" readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
      )}
    </div>
  );
}

const NewsDetail = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const articleQuery = useQuery({
    queryKey: postKeys.detail(slug),
    queryFn: () => getPost(slug),
    enabled: !!slug,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
  const article = articleQuery.isError ? undefined : articleQuery.data;
  const relatedFilters = { category: article?.category, limit: 4 };
  const relatedQuery = useQuery({
    queryKey: postKeys.list(relatedFilters),
    queryFn: () => listPosts(relatedFilters),
    enabled: !!article,
  });
  const related = relatedQuery.data?.posts.filter((post) => post.slug !== slug).slice(0, 3) ?? [];
  const missing = !slug || (articleQuery.error instanceof ApiError && articleQuery.error.status === 404);
  usePageMetadata(article
    ? detailMetadata(
      postPath(article.slug),
      article.title,
      article.metaDescription?.trim() || article.body.trim().replace(/\s+/g, " ").slice(0, 160),
      { type: "article", image: article.coverImageUrl },
    )
    : missing ? pageMetadata("/404") : entryMetadata("/news"));

  if (missing) {
    return (
      <div className={styles.notFound}>
        <h2>Article not found</h2>
        <p>The story you're looking for may have been removed or unpublished.</p>
        <Link to="/news" className={styles.primaryBtn}><ArrowLeft size={16} /> Back to News &amp; Blog</Link>
      </div>
    );
  }

  const date = postDate(article?.publishedAt);
  const body = article?.body.trim();
  const readTime = body ? Math.ceil(body.split(/\s+/).length / 200) : 0;

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.topBarInner}>
          <Link to="/news" className={styles.backLink}><ArrowLeft size={16} /> All News &amp; Blog</Link>
        </div>
      </div>

      {articleQuery.isPending ? (
        <div className={styles.container} role="status" aria-label="Loading article">
          <div className={styles.titleSkeleton} />
          <div className={styles.imageSkeleton} />
        </div>
      ) : !article ? (
        <div className={styles.notFound} role="alert">
          <h2>Article could not be loaded</h2>
          <button type="button" className={styles.primaryBtn} onClick={() => void articleQuery.refetch()}>Retry</button>
        </div>
      ) : (
        <article className={styles.container}>
          <header className={styles.header}>
            <span className={styles.category}>{postCategories[article.category]}</span>
            <h1 className={styles.title}>{article.title}</h1>
            <div className={styles.meta}>
              {article.author?.fullName && <span className={styles.author}>{article.author.fullName}</span>}
              {date && <span className={styles.metaItem}><CalendarDays size={15} />{date}</span>}
              {readTime > 0 && <span className={styles.metaItem}><Clock size={15} />{readTime} min read</span>}
            </div>
          </header>

          <div className={styles.imageWrapper}><PostImage src={article.coverImageUrl} eager /></div>

          <div className={styles.content}>
            {parseArticleBody(article.body).map((block, index) => {
              if (block.kind === "heading") return <h2 key={index}>{block.text}</h2>;
              if (block.kind === "list") {
                return <ul key={index}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
              }
              return <p key={index}>{block.text}</p>;
            })}
          </div>
          {!!article.tags?.length && (
            <ul className={styles.tags} aria-label="Article tags">
              {Array.from(new Set(article.tags)).map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}
          <ShareArticle key={article.slug} title={article.title} slug={article.slug} />

          {relatedQuery.isError ? (
            <div className={styles.relatedSection} role="status">
              <p>Related stories could not be loaded.</p>
              <button type="button" className={styles.primaryBtn} onClick={() => void relatedQuery.refetch()}>Retry</button>
            </div>
          ) : related.length > 0 && (
            <section className={styles.relatedSection}>
              <h2>More in {postCategories[article.category]}</h2>
              <div className={styles.relatedGrid}>
                {related.map((post) => (
                  <Link key={post._id} to={postPath(post.slug)} className={styles.relatedCard}>
                    <figure><PostImage src={post.coverImageUrl} /></figure>
                    <div>
                      <strong>{post.title}</strong>
                      {post.publishedAt && <span>{postDate(post.publishedAt)}</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );
};

export default NewsDetail;
