import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const inputClass = "w-full border rounded px-3 py-2";

const CreateParcel = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    type: "delivery",
    senderName: "",
    senderPhone: "",
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postcode: "",
    weightKg: 1,
    size: "small",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isCollection = form.type === "collection";

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.post("/parcels", {
        type: form.type,
        sender: { name: form.senderName, phone: form.senderPhone },
        recipient: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          address: form.address,
          city: form.city,
          postcode: form.postcode,
        },
        weightKg: Number(form.weightKg),
        size: form.size,
      });
      navigate(`/admin/parcels/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create parcel");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to="/admin" className="text-indigo-600 text-sm">← Back to dashboard</Link>
      <h1 className="text-2xl font-bold mt-2 mb-6">New {isCollection ? "collection" : "parcel"}</h1>

      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-4">{error}</p>}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
        {/* delivery or collection */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "delivery", label: "📦 Delivery" },
            { value: "collection", label: "📥 Collection" },
          ].map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setForm({ ...form, type: t.value })}
              className={`border rounded py-3 font-medium ${
                form.type === t.value ? "bg-indigo-600 text-white" : "bg-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div>
          <h2 className="font-semibold mb-3">{isCollection ? "Return to (company)" : "Sender"}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input name="senderName" placeholder={isCollection ? "e.g. ASOS Returns" : "e.g. Amazon UK"}
              value={form.senderName} onChange={handleChange} className={inputClass} required />
            <input name="senderPhone" placeholder="Phone" value={form.senderPhone}
              onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div>
          <h2 className="font-semibold mb-3">{isCollection ? "Collect from" : "Recipient"}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input name="name" placeholder="Full name" value={form.name}
              onChange={handleChange} className={inputClass} required />
            <input name="email" type="email" placeholder="Email (links to their account)" value={form.email}
              onChange={handleChange} className={inputClass} />
            <input name="phone" placeholder="Phone" value={form.phone}
              onChange={handleChange} className={inputClass} />
            <input name="address" placeholder="Address line" value={form.address}
              onChange={handleChange} className={inputClass} required />
            <input name="city" placeholder="City" value={form.city}
              onChange={handleChange} className={inputClass} required />
            <input name="postcode" placeholder="Postcode (e.g. M1 1AE)" value={form.postcode}
              onChange={handleChange} className={`${inputClass} uppercase`} required />
          </div>
        </div>

        <div>
          <h2 className="font-semibold mb-3">Parcel</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input name="weightKg" type="number" min="0.1" step="0.1" placeholder="Weight (kg)"
              value={form.weightKg} onChange={handleChange} className={inputClass} />
            <select name="size" value={form.size} onChange={handleChange} className={inputClass}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
        </div>

        <button
          disabled={saving}
          className="w-full bg-indigo-600 text-white py-3 rounded font-medium disabled:opacity-50"
        >
          {saving ? "Creating..." : isCollection ? "Book collection & label" : "Create parcel & label"}
        </button>
      </form>
    </div>
  );
};

export default CreateParcel;