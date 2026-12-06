export interface MemberProfile {
  id: string;
  name: string;
  title: string;
  profession: string;
  tenure: string;
  image: string;
  driveId?: string;
  rank?: string;
  shortBio: string;
  fullBio: string;
  category: "executive" | "directors" | "deputies" | "members" | "trustees";
}
export type EventStatus = "Upcoming" | "Ongoing" | "Past";

export interface Event {
  id: string;
  title: string;
  date: string;      // display string, e.g. "Oct 15, 2026"
  time: string;      // display string, e.g. "18:00 - 23:00 EST"
  location: string;
  image: string;
  status: EventStatus;
}
export interface Trustee {
  id: string;
  name: string;
  title: string;
  profession: string;
  experience?: string;
  tenure: string;
  image: string;
  isChair?: boolean;
  bio?: string;
}

export interface Member {
  id: string;
  title: string;
  name: string;
  profession: string;
  tenure: string;
  image: string;
}

export type NewsCategory =
  | "News"
  | "Blog"
  | "Achievement"
  | "Announcement"
  | "Career";

export interface NewsArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: NewsCategory;
  author: string;
  date: string;
  readTime: string;
  image: string;
  featured?: boolean;
}

export type GalleryCategory =
  | "Events"
  | "Graduation"
  | "Campus Life"
  | "Reunions"
  | "Sports";

export interface GalleryImage {
  id: string;
  src: string;
  caption: string;
  category: GalleryCategory;
  date?: string;
}

export interface SpotlightPerson {
  type: "Alumnus" | "Cadet";
  /** Shareable address: /spotlight/<slug> and /#<slug> on the home page. */
  slug: string;
  month: string;
  /** No honoree yet: the card shows "Coming soon" with a blank picture. */
  comingSoon?: boolean;
  name?: string;
  role?: string;
  discipline?: string;
  photo?: string;
  photoAlt?: string;
  /** Short text on the home page card. */
  achievement?: string;
  /** Full write-up on the "Read more" page (falls back to `achievement`). Blank lines separate paragraphs. */
  story?: string;
  quote?: string;
}

/* ========== Accounts (demo-only, browser-local) ========== */

export type MemberType = "Alumnus" | "Cadet" | "Staff";

export type MembershipCategory = "Full" | "Associate" | "Honorary";
export interface DemoDuesPayment {
  reference: string;
  category: MembershipCategory;
  amount: number;
  currency: "NGN" | "USD";
  paidAt: string;
  validUntil: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  memberType: MemberType;
  demoMembershipCategory?: MembershipCategory;
  demoDuesPayments?: DemoDuesPayment[];
  graduationYear: string;
  discipline: string;
  currentRole?: string;
  company?: string;
  location?: string;
  phone?: string;
  bio?: string;
  avatar?: string;
  isMentor?: boolean;
  mentorExpertise?: string[];
  /** Listed in the public alumni directory. Undefined means listed (backend default). */
  showInDirectory?: boolean;
  createdAt: string;
}

export type PublicProfile = Omit<AuthUser, "passwordHash">;

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  memberType: MemberType;
  graduationYear: string;
  discipline: string;
}

/* ========== Mentorship ========== */

export interface MentorProfile {
  id: string;
  name: string;
  photo: string;
  discipline: string;
  role: string;
  company: string;
  graduationYear: string;
  yearsExperience: string;
  expertiseTags: string[];
  bio: string;
  email?: string;
  isMember?: boolean;
}

/* ========== Job Board ========== */

export type JobType = "Full-time" | "Part-time" | "Contract" | "Internship";

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: JobType;
  category: string;
  description: string;
  applyEmail?: string;
  applyLink?: string;
  postedBy: string;
  postedDate: string;
  isUserSubmitted?: boolean;
}

/* ========== Sponsors ========== */

export interface SponsorPartner {
  id: string;
  name: string;
  logo: string;
  tier: "Platinum" | "Gold" | "Silver";
  website?: string;
}
