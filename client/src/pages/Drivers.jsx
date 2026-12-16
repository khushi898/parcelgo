import { useEffect, useState } from "react";
import api from "../api/axios";

const emptyForm = { name: "", email: "", phone: "", vehicleReg: "", password: "" };
const inputClass = "w-full border rounded px-3 py-2";

const Drivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDrivers = async () => {
    try {
      const res = await api.get("/users/drivers");
      setDrivers(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load drivers");
    }
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await api.post("/users/drivers", form);
      setMessage(`Driver ${res.data.name} created`);
      setForm(emptyForm);
      loadDrivers();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create driver");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    setError("");
    setMessage("");
    try {
      const res = await api.patch(`/users/${id}/toggle`);
      setMessage(res.data.message);
      loadDrivers();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update driver");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Drivers</h1>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</p>}
      {message && <p className="bg-green-100 text-green-700 p-2 rounded mb-4">{message}</p>}

      {/* create driver */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="font-semibold mb-3">Add a driver</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input name="name" placeholder="Full name" value={form.name}
            onChange={handleChange} className={inputClass} required />
          <input name="email" type="email" placeholder="Email" value={form.email}
            onChange={handleChange} className={inputClass} required />
          <input name="phone" placeholder="Phone" value={form.phone}
            onChange={handleChange} className={inputClass} required />
          <input name="vehicleReg" placeholder="Van reg (e.g. AB12 CDE)" value={form.vehicleReg}
            onChange={handleChange} className={`${inputClass} uppercase`} required />
          <input name="password" type="password" placeholder="Password (min 6)" value={form.password}
            onChange={handleChange} className={inputClass} required />
          <button
            disabled={saving}
            className="bg-indigo-600 text-white rounded font-medium py-2 disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add driver"}
          </button>
        </div>
      </form>

      {/* drivers list */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Van</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d._id} className="border-t">
                <td className="p-3 font-medium">{d.name}</td>
                <td className="p-3">{d.email}</td>
                <td className="p-3">{d.phone}</td>
                <td className="p-3 font-mono">{d.vehicleReg}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      d.isActive ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {d.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => handleToggle(d._id)}
                    className={`px-3 py-1 rounded text-xs font-medium text-white ${
                      d.isActive ? "bg-red-600" : "bg-green-600"
                    }`}
                  >
                    {d.isActive ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}

            {drivers.length === 0 && (
              <tr>
                <td colSpan="6" className="p-6 text-center text-gray-500">
                  No drivers yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Drivers;