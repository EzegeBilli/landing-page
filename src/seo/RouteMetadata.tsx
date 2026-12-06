import { useLocation } from "react-router-dom";
import { normalizePath, pageMetadata } from "./metadata";
import { usePageMetadata } from "./usePageMetadata";

export default function RouteMetadata() {
  const { pathname } = useLocation();
  const path = normalizePath(pathname);
  // The detail pages set metadata from their API response.
  const loadsDetail = /^\/(?:news|events|business-directory)\/[^/]+$/.test(path) && path !== "/events/my-events";
  usePageMetadata(loadsDetail ? undefined : pageMetadata(pathname));
  return null;
}
