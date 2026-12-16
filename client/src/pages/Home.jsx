import { useState } from "react";
import { useNavigate } from "react-router-dom";

const Home = () => {
  const [number, setNumber] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (number.trim()) navigate(`/track/${number.trim().toUpperCase()}`);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <h1 className="text-3xl font-bold mb-2">Track your parcel</h1>
      <p className="text-gray-600 mb-6">Enter your tracking number, e.g. PG12345678</p>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="Tracking number"
          className="flex-1 border rounded px-4 py-3 uppercase bg-white"
        />
        <button className="bg-indigo-600 text-white px-6 rounded font-medium">Track</button>
      </form>
    </div>
  );
};

export default Home;