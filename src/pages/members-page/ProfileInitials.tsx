import styles from "./MembersPage.module.css";

export default function ProfileInitials({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).map((part) => part.charAt(0)).join("");
  return <span className={styles.profileInitials} aria-hidden="true">{initials}</span>;
}
