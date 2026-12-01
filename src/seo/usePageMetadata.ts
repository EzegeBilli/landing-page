import { useEffect } from "react";
import { metadataHtml, type PageMetadata } from "./metadata";

export function usePageMetadata(metadata?: PageMetadata) {
  const html = metadata ? metadataHtml(metadata) : undefined;
  useEffect(() => {
    if (!html) return;
    const template = document.createElement("template");
    template.innerHTML = html;
    document.head.querySelectorAll("[data-page-seo]").forEach((tag) => tag.remove());
    document.head.append(template.content);
  }, [html]);
}
