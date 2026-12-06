import { ChevronDown, LogOut, Menu, User, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import logo from "../../assets/images/svg/Asset 7@2x.png";
import { navGroups } from "../../constants/NavLinks";
import { useAuth } from "../../context/auth/useAuth";
import { Button } from "../ui/button/Button";
import styles from "./Navbar.module.css";

function NavbarContent({ pathname }: { pathname: string }) {
  const [scrolled, setScrolled] = useState(() => typeof window !== "undefined" && window.scrollY > 10);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const groupRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();

  const closeMenu = () => {
    setOpenGroup(null);
    setMobileOpen(false);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) closeMenu();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Main navigation"
      className={`${styles.navbar} ${scrolled || mobileOpen || openGroup || pathname !== "/" ? styles.solid : ""}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (openGroup) {
          setOpenGroup(null);
          groupRef.current?.focus();
        } else if (mobileOpen) {
          setMobileOpen(false);
          toggleRef.current?.focus();
        }
      }}
    >
      <div className={styles.container}>
        <Link to="/" className={styles.logo} aria-label="NMU Alumni Network home" onClick={closeMenu}>
          <img src={logo} alt="Nigeria Maritime University Alumni Association logo" />
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className={styles.mobileToggle}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          aria-controls={menuId}
          onClick={() => {
            setMobileOpen(!mobileOpen);
            setOpenGroup(null);
          }}
        >
          {mobileOpen ? <X size={26} /> : <Menu size={26} />}
        </button>

        <div id={menuId} className={`${styles.menu} ${mobileOpen ? styles.menuOpen : ""}`}>
          <ul className={styles.primaryLinks}>
            <li>
              <NavLink to="/" end className={styles.navLink} onClick={closeMenu}>Home</NavLink>
            </li>
            {navGroups.map((group, index) => {
              const isOpen = openGroup === group.name;
              const isActive = group.links.some(({ path }) =>
                pathname === path || pathname.startsWith(`${path}/`),
              );
              const panelId = `${menuId}-${index}`;

              return (
                <li key={group.name} className={styles.group}>
                  <button
                    ref={isOpen ? groupRef : undefined}
                    type="button"
                    className={`${styles.navLink} ${styles.groupToggle} ${isActive ? styles.active : ""}`}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenGroup(isOpen ? null : group.name)}
                  >
                    {group.name}
                    <ChevronDown size={15} aria-hidden="true" />
                  </button>
                  <ul className={styles.subnav} id={panelId} hidden={!isOpen}>
                    {group.links.map((link) => (
                      <li key={link.path}>
                        <NavLink to={link.path} className={styles.subnavLink} onClick={closeMenu}>
                          {link.name}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>

          <div className={styles.actions}>
            {isAuthenticated ? (
              <>
                <Link to="/profile" className={styles.profilePill} onClick={closeMenu}>
                  <User size={15} aria-hidden="true" /> {user?.fullName.split(" ")[0] || "My Profile"}
                </Link>
                <Button variant="ghost" onClick={() => {
                  logout();
                  closeMenu();
                  navigate("/login");
                }}>
                  <LogOut size={15} aria-hidden="true" /> Log Out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link to="/login" onClick={closeMenu}>Log In</Link>
                </Button>
                <Button asChild>
                  <Link to="/register" onClick={closeMenu}>Join the Network</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export function Navbar() {
  const { pathname } = useLocation();
  return <NavbarContent key={pathname} pathname={pathname} />;
}
