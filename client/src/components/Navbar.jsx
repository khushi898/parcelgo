import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import homePath from "../utils/homePath";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-indigo-600 text-white print:hidden">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold">
          📦 ParcelGo
        </Link>

        <div className="flex items-center gap-4 text-sm">
          <Link to="/" className="hover:underline">
            Track
          </Link>

          {user ? (
            <>
              <Link to={homePath(user.role)} className="hover:underline">
                {user.role === "admin" && "Dashboard"}
                {user.role === "driver" && "My Route"}
                {user.role === "customer" && "My Parcels"}
              </Link>
              {user.role === "admin" && (
                <>
                  <Link to="/admin/routes" className="hover:underline">
                    Routes
                  </Link>
                  <Link to="/admin/drivers" className="hover:underline">
                    Drivers
                  </Link>
                  <Link to="/admin/map" className="hover:underline">
                    Live map
                  </Link>
                </>
              )}
              <span className="hidden sm:inline opacity-80">
                Hi, {user.name.split(" ")[0]}
              </span>
              <button
                onClick={handleLogout}
                className="bg-white text-indigo-600 px-3 py-1 rounded font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-white text-indigo-600 px-3 py-1 rounded font-medium"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;