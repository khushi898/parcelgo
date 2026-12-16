import { useAuth } from "../context/AuthContext";

const MyParcels = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">My Parcels</h1>
      <p className="text-gray-600">Welcome {user.name} — your parcels are coming in Step 17.</p>
    </div>
  );
};

export default MyParcels;