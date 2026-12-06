import socialPhoto from "../assets/images/gallery/gallery-14.jpg";
import logo from "../assets/images/svg/Asset 7@2x.png";
import { allMembers } from "../mockdata/membersData";
import { SPOTLIGHTS } from "../components/pages/home-comps/spotlight/spotlightData";

const siteName = "NMU Alumni Network";
const organizationName = "Nigeria Maritime University Alumni Association";
export const siteOrigin = new URL(
  import.meta.env.VITE_SITE_URL || "https://nmuaa.org",
).origin;

export interface PageMetadata {
  title: string;
  description?: string;
  path?: string;
  noindex?: boolean;
  image?: string;
  type?: "article";
  structuredData?: object;
}

function page(path: string, title: string, description: string): PageMetadata {
  return { path, title: `${title} | ${siteName}`, description };
}

const organizationId = `${siteOrigin}/#organization`;
const websiteId = `${siteOrigin}/#website`;
const homeDescription = "Connect with graduates of Nigeria Maritime University in Okerenkoko, Delta State. Explore alumni leadership, events, news, career resources, and mentorship.";

export const publicPages = [
  {
    ...page("/", organizationName, homeDescription),
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": organizationId,
          name: organizationName,
          alternateName: [siteName, "NMUAA"],
          url: `${siteOrigin}/`,
          logo: new URL(logo, siteOrigin).href,
          description: homeDescription,
          address: {
            "@type": "PostalAddress",
            addressLocality: "Okerenkoko",
            addressRegion: "Delta State",
            addressCountry: "NG",
          },
        },
        {
          "@type": "WebSite",
          "@id": websiteId,
          url: `${siteOrigin}/`,
          name: siteName,
          alternateName: "NMUAA",
          inLanguage: "en-NG",
          publisher: { "@id": organizationId },
        },
      ],
    },
  },
  page("/about", "About the NMU Alumni Association", "Learn about the mission and work of the Nigeria Maritime University Alumni Association and how it connects graduates of NMU."),
  page("/leadership", "Alumni Leadership", "Meet the executives, directors, and trustees serving the Nigeria Maritime University Alumni Association."),
  page("/deputy-directors", "Deputy Directors", "Meet the deputy directors supporting the Nigeria Maritime University Alumni Association and read their biographies."),
  page("/leaderships", "Alumni Governance", "Learn about NMU Alumni Association governance, including the National Executive Council, Board of Trustees, and election bodies."),
  page("/events", "Alumni Events", "Explore Nigeria Maritime University alumni reunions, seminars, maritime summits, and other gatherings."),
  page("/news", "Alumni News & Blog", "Read Nigeria Maritime University alumni news, announcements, community stories, and perspectives on maritime affairs."),
  page("/gallery", "Campus & Alumni Photo Gallery", "Explore photographs of campus life, cadet activities, and events at Nigeria Maritime University."),
  page("/mentorship", "Alumni Mentorship", "Explore the NMU alumni mentorship programme and find graduates who share experience and guidance with the maritime community."),
  page("/directory", "Alumni Directory", "Browse the Nigeria Maritime University alumni directory by name, discipline, role, or location."),
  page("/jobs", "Alumni Job Board", "Browse jobs and internships shared on the Nigeria Maritime University alumni job board."),
  page("/business-directory", "Alumni Business Directory", "Browse businesses and services in the Nigeria Maritime University alumni community."),
  ...Object.values(SPOTLIGHTS).filter((person) => !person.comingSoon).map((person) => ({
    ...page(
      `/spotlight/${person.slug}`,
      `${person.type} of the Month${person.name ? `: ${person.name}` : ""}`,
      `${person.name ?? "Meet our honoree"}, ${person.type} of the Month for ${person.month} at the Nigeria Maritime University Alumni Association.`,
    ),
    image: person.photo,
  })),
  ...allMembers.map((member) => page(
    `/${member.category === "deputies" ? "deputy-directors" : "leadership"}/${member.id}`,
    member.name,
    `Meet ${member.name}, ${member.title} in the Nigeria Maritime University Alumni Association.`,
  )),
] as (PageMetadata & { path: string })[];

export const privatePages = {
  "/register": "Register",
  "/login": "Log In",
  "/verify-email": "Verify Email",
  "/pending-approval": "Pending Approval",
  "/profile": "My Profile",
  "/events/my-events": "My Events",
};

const metadataByPath = new Map(publicPages.map((entry) => [entry.path, entry]));

export function normalizePath(pathname: string) {
  return (pathname.replace(/\/+$/, "") || "/").toLowerCase();
}

export function pageMetadata(pathname: string): PageMetadata {
  const path = normalizePath(pathname);
  const privateTitle = privatePages[path as keyof typeof privatePages];
  return metadataByPath.get(path) ?? {
    title: `${privateTitle ?? "Page Not Found"} | ${siteName}`,
    noindex: true,
  };
}

export function entryMetadata(section: "/news" | "/events" | "/business-directory"): PageMetadata {
  const metadata = pageMetadata(section);
  return { title: metadata.title, description: metadata.description };
}

export function detailMetadata(path: string, title: string, description: string, options?: Pick<PageMetadata, "image" | "type">) {
  return { ...page(path, title, description), ...options };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function imageUrl(value?: string) {
  try {
    const url = new URL(value || socialPhoto, siteOrigin);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    // Use the site image if the supplied URL is malformed.
  }
  return new URL(socialPhoto, siteOrigin).href;
}

export function metadataHtml(metadata: PageMetadata) {
  const { title, description, path, noindex, type, structuredData } = metadata;
  const meta = (attribute: "name" | "property", key: string, value: string) =>
    `<meta data-page-seo ${attribute}="${key}" content="${escapeHtml(value)}">`;
  const tags = [`<title data-page-seo>${escapeHtml(title)}</title>`];
  if (noindex) return [...tags, meta("name", "robots", "noindex, follow")].join("\n");

  const canonical = path ? new URL(path, siteOrigin).href : undefined;
  const image = imageUrl(metadata.image);
  if (description) tags.push(meta("name", "description", description));
  if (canonical) {
    tags.push(`<link data-page-seo rel="canonical" href="${escapeHtml(canonical)}">`, meta("property", "og:url", canonical));
  }
  tags.push(
    meta("property", "og:type", type ?? "website"),
    meta("property", "og:locale", "en_NG"),
    meta("property", "og:site_name", siteName),
    meta("property", "og:title", title),
    meta("property", "og:image", image),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:image", image),
  );
  if (image === imageUrl()) {
    const alt = "Senior command members at Nigeria Maritime University";
    tags.push(meta("property", "og:image:alt", alt), meta("name", "twitter:image:alt", alt));
    tags.push(meta("property", "og:image:width", "996"), meta("property", "og:image:height", "664"));
  }
  if (description) tags.push(meta("property", "og:description", description), meta("name", "twitter:description", description));
  if (structuredData) {
    tags.push(`<script data-page-seo type="application/ld+json">${JSON.stringify(structuredData).replaceAll("<", "\\u003c")}</script>`);
  }
  return tags.join("\n");
}
