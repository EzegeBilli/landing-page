import { ImageOff } from "lucide-react";
import { useState } from "react";
import styles from "./NewsCard.module.css";

interface Props {
  src?: string;
  eager?: boolean;
}

export default function PostImage({ src, eager }: Props) {
  const [failedSrc, setFailedSrc] = useState<string>();
  let url: URL | undefined;
  try {
    url = src ? new URL(src) : undefined;
  } catch {
    // Invalid cover URLs use the same placeholder as missing covers.
  }

  if (!url || !["http:", "https:"].includes(url.protocol) || failedSrc === src) {
    return <span className={styles.imageFallback} aria-hidden="true"><ImageOff size={28} /></span>;
  }

  return <img className={styles.image} src={url.href} alt="" loading={eager ? "eager" : "lazy"}
    fetchPriority={eager ? "high" : undefined} onError={() => setFailedSrc(src)} />;
}
