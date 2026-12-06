import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays } from "lucide-react";
import { postCategories, postDate, postPath, type PostSummary } from "../../../../api/posts";
import PostImage from "./PostImage";
import styles from "./NewsCard.module.css";

const NewsCard = ({ article }: { article: PostSummary }) => {
  const path = postPath(article.slug);
  const date = postDate(article.publishedAt);

  return (
    <article className={styles.card}>
      <Link to={path} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
        <PostImage src={article.coverImageUrl} />
        <span className={styles.badge}>{postCategories[article.category]}</span>
      </Link>

      <div className={styles.content}>
        {date && <div className={styles.meta}><span><CalendarDays size={14} />{date}</span></div>}
        <h3 className={styles.title}><Link to={path}>{article.title}</Link></h3>
        {article.metaDescription && <p className={styles.excerpt}>{article.metaDescription}</p>}

        <div className={styles.footer}>
          <span className={styles.author}>{article.author?.fullName}</span>
          <Link to={path} className={styles.link}>Read More<span className={styles.visuallyHidden}>: {article.title}</span> <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  );
};

export default NewsCard;
