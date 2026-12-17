import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import  homePath  from "../utils/homePath";

// links for each role
const LINKS = {
  admin: [
    { to: "/admin", label: "Dashboard", end: true },
    { to: "/admin/routes", label: "Routes" },
    { to: "/admin/drivers", label: "Drivers" },
    { to: "/admin/map", label: "Live map" },
  ],
  driver: [
    { to: "/driver", label: "My Route", end: true },
    { to: "/driver/scan", label: "Scan" },
  ],
  customer: [{ to: "/my-parcels", label: "My Parcels" }],
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // close the phone menu whenever the page changes
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const links = [{ to: "/", label: "Track", end: true }, ...(user ? LINKS[user.role] || [] : [])];

  const linkClass = ({ isActive }) =>
    `block px-3 py-2 rounded font-medium ${isActive ? "bg-white/20" : "hover:bg-white/10"}`;

  const authButtons = user ? (
    <>
      <span className="px-3 py-2 text-white/80 text-sm">Hi, {user.name.split(" ")[0]}</span>
      <button onClick={handleLogout} className="mx-3 md:mx-0 bg-white text-blue-700 px-3 py-1.5 rounded font-medium">
        Logout
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClass}>Login</NavLink>
      <Link to="/register" className="mx-3 md:mx-0 bg-white text-blue-700 px-3 py-1.5 rounded font-medium text-center">
        Sign up
      </Link>
    </>
  );

  return (
    <nav className="bg-blue-700 text-white print:hidden">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to={user ? homePath(user.role) : "/"} className="text-xl font-bold">
          📦 ParcelGo
        </Link>

        {/* desktop */}
        <div className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          <div className="flex items-center gap-2 ml-2">{authButtons}</div>
        </div>

        {/* phone ☰ button */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-2xl w-10 h-10 flex items-center justify-center rounded hover:bg-white/10"
          aria-label="Menu"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {/* phone dropdown */}
      {open && (
        <div className="md:hidden border-t border-white/20 px-2 pb-3 pt-2 flex flex-col gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
          <div className="border-t border-white/20 mt-2 pt-2 flex flex-col gap-2">{authButtons}</div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;