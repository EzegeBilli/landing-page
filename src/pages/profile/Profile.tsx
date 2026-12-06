import Loader from "../../components/ui/loader/Loader";
import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Briefcase,
  Building2,
  Camera,
  ChevronRight,
  GraduationCap,
  Handshake,
  Landmark,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Store,
  UserRound,
  UsersRound,
} from "lucide-react";
import styles from "./Profile.module.css";
import { useAuth } from "../../context/auth/useAuth";
import type { ProfileFormValues } from "../../context/auth/authContextDef";
import { DISCIPLINES, DISCIPLINE_GROUPS, GRADUATION_YEARS } from "../../constants/Disciplines";
import { resizeImageFile } from "../../utils/resizeImage";
import { toast } from "../../components/toast/toast";
import type { PublicProfile } from "../../types";
import DemoMembership from "./DemoMembership";
import MentorshipRequests from "./MentorshipRequests";
import BusinessRequests from "./BusinessRequests";

// Limits enforced by PATCH /api/users/me/mentor.
const MAX_EXPERTISE_TAGS = 10;
const MAX_EXPERTISE_LENGTH = 60;

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

const formFromUser = (user: PublicProfile | null): ProfileFormValues => ({
  fullName: user?.fullName || "",
  discipline: user?.discipline || "",
  graduationYear: user?.graduationYear || "",
  currentRole: user?.currentRole || "",
  company: user?.company || "",
  location: user?.location || "",
  phone: user?.phone || "",
  bio: user?.bio || "",
  showInDirectory: user?.showInDirectory ?? true,
});

const Profile = () => {
  const { user, isDemo, saveProfile, saveAvatar, saveMentorSettings, logout } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarError, setAvatarError] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [form, setForm] = useState(() => formFromUser(user));

  const [mentorEditing, setMentorEditing] = useState(false);
  const [mentorSaving, setMentorSaving] = useState(false);
  const [mentorError, setMentorError] = useState("");
  const [isMentor, setIsMentor] = useState(user?.isMentor || false);
  const [expertiseInput, setExpertiseInput] = useState(
    user?.mentorExpertise?.join(", ") || ""
  );

  if (!user) return null;

  // Keep a saved value selectable even if it isn't in the standard lists.
  const disciplineIsListed = (DISCIPLINES as readonly string[]).includes(form.discipline);
  const yearIsListed = (GRADUATION_YEARS as readonly string[]).includes(form.graduationYear);

  const startEditing = () => {
    setForm(formFromUser(user));
    setSaveError("");
    setEditing(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError("");
    const result = await saveProfile(form);
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setEditing(false);
    toast.success("Profile saved.");
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file.");
      return;
    }

    let dataUrl: string;
    try {
      dataUrl = await resizeImageFile(file);
    } catch {
      setAvatarError("Couldn't load that image. Try another one.");
      return;
    }

    setAvatarUploading(true);
    setAvatarError("");
    const result = await saveAvatar(dataUrl);
    setAvatarUploading(false);
    if (!result.ok) {
      setAvatarError(result.error);
      return;
    }
    toast.success("Profile photo updated.");
  };

  const startMentorEditing = () => {
    setIsMentor(user.isMentor || false);
    setExpertiseInput(user.mentorExpertise?.join(", ") || "");
    setMentorError("");
    setMentorEditing(true);
  };

  const handleSaveMentorSettings = async () => {
    if (mentorSaving) return;
    const mentorExpertise = expertiseInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (mentorExpertise.length > MAX_EXPERTISE_TAGS) {
      setMentorError(`Add at most ${MAX_EXPERTISE_TAGS} areas of expertise.`);
      return;
    }
    if (mentorExpertise.some((t) => t.length > MAX_EXPERTISE_LENGTH)) {
      setMentorError(`Each area must be ${MAX_EXPERTISE_LENGTH} characters or fewer.`);
      return;
    }

    setMentorSaving(true);
    setMentorError("");
    const result = await saveMentorSettings({ isMentor, mentorExpertise });
    setMentorSaving(false);
    if (!result.ok) {
      setMentorError(result.error);
      return;
    }
    setMentorEditing(false);
    toast.success("Mentor settings saved.");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const profileFields = [
    { label: "Email address", value: user.email, Icon: Mail },
    { label: "Current role", value: user.currentRole, Icon: Briefcase },
    { label: "Company", value: user.company, Icon: Building2 },
    { label: "Location", value: user.location, Icon: MapPin },
    { label: "Phone", value: user.phone, Icon: Phone },
    { label: "Alumni directory", value: user.showInDirectory === false ? "Hidden" : "Listed", Icon: UsersRound },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.avatarWrap}>
            {user.avatar ? (
              <img src={user.avatar} alt={user.fullName} className={styles.avatarImg} />
            ) : (
              <div className={styles.avatar}>{initials(user.fullName)}</div>
            )}
            <button
              type="button"
              className={styles.avatarEditBtn}
              onClick={handleAvatarClick}
              disabled={avatarUploading}
              aria-label={avatarUploading ? "Uploading profile picture" : "Change profile picture"}
            >
              <Camera size={16} aria-hidden="true" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleAvatarChange}
            />
          </div>
          <div className={styles.identity}>
            <p className={styles.eyebrow}>Member profile</p>
            <h1>{user.fullName}</h1>
            <div className={styles.badgeRow}>
              {user.memberType && <span className={styles.badge}>{user.memberType}</span>}
              {user.isMentor && <span className={styles.mentorBadge}><Handshake size={14} aria-hidden="true" /> Mentor</span>}
            </div>
            {(user.discipline || user.graduationYear) && (
              <p className={styles.education}>
                <GraduationCap size={18} aria-hidden="true" />
                <span>{[user.discipline, user.graduationYear && `Class of ${user.graduationYear}`].filter(Boolean).join(" / ")}</span>
              </p>
            )}
            {avatarUploading && (
              <Loader inline label="Uploading photo..." />
            )}
            {avatarError && (
              <p className={styles.avatarError} role="alert">{avatarError}</p>
            )}
          </div>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" /> Log Out
          </button>
        </div>
      </header>

      <div className={styles.container}>
        <div className={styles.grid}>
          <div className={styles.mainColumn}>
            <section className={styles.card} aria-labelledby="profile-details-title">
              <div className={styles.cardHeader}>
                <h2 id="profile-details-title"><UserRound size={22} aria-hidden="true" /> Profile details</h2>
                {!editing && (
                  <button
                    type="button"
                    className={styles.editBtn}
                    onClick={startEditing}
                  >
                    <Pencil size={16} aria-hidden="true" /> Edit profile
                  </button>
                )}
              </div>

              {!editing ? (
                <div>
                  <dl className={styles.detailGrid}>
                    {profileFields.map(({ label, value, Icon }) => (
                      <div className={styles.detailItem} key={label}>
                        <Icon size={18} aria-hidden="true" />
                        <div>
                          <dt>{label}</dt>
                          <dd>{value || "Not added"}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                  <div className={styles.bio}>
                    <h3>About me</h3>
                    <p>{user.bio || "Add a short bio to introduce yourself to fellow alumni."}</p>
                  </div>
                </div>
              ) : (
                <form className={styles.form} onSubmit={handleSave}>
                  <div className={styles.field}>
                    <label htmlFor="fullName">Full Name</label>
                    <input
                      id="fullName"
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                    />
                  </div>

                  <div className={styles.row}>
                    <div className={styles.field}>
                      <label htmlFor="discipline">Discipline</label>
                      <select
                        id="discipline"
                        value={form.discipline}
                        onChange={(e) =>
                          setForm({ ...form, discipline: e.target.value })
                        }
                      >
                        <option value="">Select discipline</option>
                        {form.discipline && !disciplineIsListed && (
                          <option value={form.discipline}>{form.discipline}</option>
                        )}
                        {DISCIPLINE_GROUPS.map((g) => (
                          <optgroup key={g.faculty} label={g.faculty}>
                            {g.programmes.map((d) => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="graduationYear">Graduation Year</label>
                      <select
                        id="graduationYear"
                        value={form.graduationYear}
                        onChange={(e) =>
                          setForm({ ...form, graduationYear: e.target.value })
                        }
                      >
                        <option value="">Select year</option>
                        {form.graduationYear && !yearIsListed && (
                          <option value={form.graduationYear}>{form.graduationYear}</option>
                        )}
                        {GRADUATION_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.row}>
                    <div className={styles.field}>
                      <label htmlFor="currentRole">Current Role</label>
                      <input
                        id="currentRole"
                        value={form.currentRole}
                        onChange={(e) =>
                          setForm({ ...form, currentRole: e.target.value })
                        }
                        placeholder="e.g. Chief Engineer"
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="company">Company</label>
                      <input
                        id="company"
                        value={form.company}
                        onChange={(e) =>
                          setForm({ ...form, company: e.target.value })
                        }
                        placeholder="e.g. NLNG"
                      />
                    </div>
                  </div>

                  <div className={styles.row}>
                    <div className={styles.field}>
                      <label htmlFor="location">Location</label>
                      <input
                        id="location"
                        value={form.location}
                        onChange={(e) =>
                          setForm({ ...form, location: e.target.value })
                        }
                        placeholder="e.g. Lagos, Nigeria"
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="phone">Phone</label>
                      <input
                        id="phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) =>
                          setForm({ ...form, phone: e.target.value })
                        }
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="bio">Bio</label>
                    <textarea
                      id="bio"
                      rows={4}
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      placeholder="Tell fellow alumni about yourself…"
                    />
                  </div>

                  <div className={styles.field}>
                    <label className={styles.toggleRow}>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={form.showInDirectory}
                        onChange={(e) =>
                          setForm({ ...form, showInDirectory: e.target.checked })
                        }
                        aria-describedby="showInDirectory-help"
                      />
                      Show me in the alumni directory
                    </label>
                    <p id="showInDirectory-help" className={styles.toggleHelp}>
                      Other visitors can see your name, photo, programme, role, company and location.
                    </p>
                  </div>

                  {saveError && (
                    <p className={styles.formError} role="alert">{saveError}</p>
                  )}

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={() => setEditing(false)}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button type="submit" className={styles.saveBtn} disabled={saving}>
                      {saving ? <Loader inline label="Saving…" /> : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <BusinessRequests userId={user.id} isDemo={isDemo} />

            <section className={styles.card} aria-labelledby="network-links-title">
              <h2 id="network-links-title">Explore the network</h2>
              <div className={styles.quickLinks}>
                <Link to="/directory"><UsersRound size={20} aria-hidden="true" /> Alumni Directory <ChevronRight size={16} aria-hidden="true" /></Link>
                <Link to="/jobs"><Briefcase size={20} aria-hidden="true" /> Job Board <ChevronRight size={16} aria-hidden="true" /></Link>
                <Link to="/business-directory"><Store size={20} aria-hidden="true" /> Business Directory <ChevronRight size={16} aria-hidden="true" /></Link>
                <Link to="/leadership"><Landmark size={20} aria-hidden="true" /> Alumni Leadership <ChevronRight size={16} aria-hidden="true" /></Link>
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className={styles.sidebar} aria-label="Mentorship">
            {/* Mentor settings */}
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2><Handshake size={22} aria-hidden="true" /> Mentorship</h2>
                {!mentorEditing && (
                  <button
                    type="button"
                    className={styles.editBtn}
                    onClick={startMentorEditing}
                  >
                    <Pencil size={16} aria-hidden="true" /> Edit settings
                  </button>
                )}
              </div>

              {!mentorEditing ? (
                <div>
                  <span className={styles.availability} data-available={!!user.isMentor}>
                    {user.isMentor ? "Available as a mentor" : "Mentoring inactive"}
                  </span>
                  <p className={styles.mentorStatus}>
                    {user.isMentor
                      ? "Alumni and cadets can send you mentorship requests."
                      : "Enable mentoring in your settings to offer guidance to alumni and cadets."}
                  </p>
                  {user.isMentor && user.mentorExpertise && (
                    <div className={styles.tags}>
                      {user.mentorExpertise.map((tag) => (
                        <span key={tag} className={styles.tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.form}>
                  <label className={styles.toggleRow}>
                    <input
                      type="checkbox"
                      checked={isMentor}
                      onChange={(e) => setIsMentor(e.target.checked)}
                    />
                    Available as a mentor
                  </label>

                  {isMentor && (
                    <div className={styles.field}>
                      <label htmlFor="expertise">
                        Areas of expertise (comma-separated)
                      </label>
                      <input
                        id="expertise"
                        value={expertiseInput}
                        onChange={(e) => setExpertiseInput(e.target.value)}
                        placeholder="e.g. Watchkeeping, Port Operations"
                      />
                    </div>
                  )}

                  {mentorError && (
                    <p className={styles.formError} role="alert">{mentorError}</p>
                  )}

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={() => setMentorEditing(false)}
                      disabled={mentorSaving}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={styles.saveBtn}
                      onClick={handleSaveMentorSettings}
                      disabled={mentorSaving}
                    >
                      {mentorSaving ? <Loader inline label="Saving…" /> : "Save"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <MentorshipRequests userId={user.id} isMentor={!!user.isMentor} isDemo={isDemo} />
          </aside>
        </div>
        <div className={styles.membership}>
          <DemoMembership />
        </div>
      </div>
    </div>
  );
};

export default Profile;
