import { useAuth } from "../context/AuthContext";

const DriverRoute = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">My Route</h1>
      <p className="text-gray-600">Welcome {user.name} — your stops are coming in Step 13.</p>
    </div>
  );
};

export default DriverRoute;