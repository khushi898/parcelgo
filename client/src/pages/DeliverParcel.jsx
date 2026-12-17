import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import api from "../api/axios";

const PLACES = ["Handed to customer", "Front door", "Porch", "Back door", "Through letterbox"];

// shrink a phone photo to max 1280px so it uploads fast and stays under 5 MB
const compressImage = (file, maxSize = 1280) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.8);
    };
    img.src = URL.createObjectURL(file);
  });

const DeliverParcel = () => {
  const { trackingNumber } = useParams();
  const [params] = useSearchParams();
  const scanned = params.get("scanned") || ""; // set by the handover scan
  const navigate = useNavigate();

  const [parcel, setParcel] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [place, setPlace] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // the parcel was only "seen" if the scanned code matches this parcel
  const scanOk = scanned.toUpperCase() === trackingNumber.toUpperCase();

  useEffect(() => {
    api
      .get(`/driver/parcels/scan/${trackingNumber}`)
      .then((res) => {
        setParcel(res.data);
        // pre-select the customer's choice
        const pref = res.data.preference;
        if (pref?.option === "safe_place") setPlace(`Safe place – ${pref.note}`);
        if (pref?.option === "neighbour") setPlace(`Neighbour – ${pref.note}`);
      })
      .catch((err) => setError(err.response?.data?.message || "Parcel not found"));
  }, [trackingNumber]);

  const handlePhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const small = await compressImage(file);
    setPhoto(small);
    setPreview(URL.createObjectURL(small));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!scanOk) return setError("Scan the parcel before handing it over");
    if (!photo) return setError("Please take a photo first");
    if (!place.trim()) return setError("Please choose where you left it");

    setSaving(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("photo", photo, "proof.jpg");
      formData.append("deliveredTo", place.trim());
      formData.append("scanned", scanned); // server checks this matches

      await api.patch(`/driver/parcels/${parcel._id}/deliver`, formData);
      navigate("/driver"); // back to the route
    } catch (err) {
      setError(err.response?.data?.message || "Could not deliver parcel");
    } finally {
      setSaving(false);
    }
  };

  if (!parcel) {
    return (
      <div className="max-w-md mx-auto px-4 py-6">
        <Link to="/driver" className="text-indigo-600 text-sm">← Back to my route</Link>
        <p className="mt-4">{error || "Loading..."}</p>
      </div>
    );
  }

  const pref = parcel.preference;
  const prefText =
    pref?.option === "safe_place"
      ? `Safe place – ${pref.note}`
      : pref?.option === "neighbour"
      ? `Neighbour – ${pref.note}`
      : null;

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <Link to="/driver" className="text-indigo-600 text-sm">← Back to my route</Link>
      <h1 className="text-2xl font-bold mt-2">Deliver parcel</h1>

      {/* parcel summary */}
      <div className="bg-white rounded-lg shadow p-4 mt-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold">
            {parcel.stopNumber}
          </div>
          <div>
            <p className="font-semibold">{parcel.recipient.name}</p>
            <p className="text-sm text-gray-600">
              {parcel.recipient.address}, <span className="font-bold">{parcel.recipient.postcode}</span>
            </p>
            <p className="text-xs text-gray-400 font-mono">{parcel.trackingNumber}</p>
          </div>
        </div>
      </div>

      {parcel.type === "collection" ? (
        <p className="bg-yellow-100 text-yellow-800 p-3 rounded mt-4">
          This is a <b>collection</b>. Use <b>Scan to collect</b> on your route instead.
        </p>
      ) : parcel.status !== "out_for_delivery" ? (
        <p className="bg-yellow-100 text-yellow-800 p-3 rounded mt-4">
          This parcel must be <b>Out for delivery</b> before you can deliver it.
        </p>
      ) : !scanOk ? (
        /* 0. handover scan first */
        <div className="bg-white rounded-lg shadow p-4 mt-4 text-center space-y-3">
          <p className="text-3xl">📷</p>
          <p className="font-semibold">Scan the parcel first</p>
          <p className="text-sm text-gray-600">
            Scan the label in front of the customer so we know it's the right parcel.
          </p>
          <Link
            to={`/driver/scan?mode=handover&expect=${parcel.trackingNumber}`}
            className="block bg-green-600 text-white py-3 rounded-lg font-semibold"
          >
            Scan {parcel.trackingNumber}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <p className="bg-green-50 text-green-800 rounded-lg px-3 py-2 text-sm">
            ✅ Parcel scanned — {scanned}
          </p>

          {/* 1. photo */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-2">1. Take a photo</h2>
            <label className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer">
              {preview ? (
                <img src={preview} alt="Proof" className="mx-auto rounded max-h-64" />
              ) : (
                <span className="text-gray-500">📷 Tap to take photo</span>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhoto}
                className="hidden"
              />
            </label>
            {preview && <p className="text-xs text-gray-500 mt-2 text-center">Tap the photo to retake</p>}
          </div>

          {/* 2. where */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-2">2. Where did you leave it?</h2>

            <div className="grid grid-cols-2 gap-2">
              {prefText && (
                <button
                  type="button"
                  onClick={() => setPlace(prefText)}
                  className={`col-span-2 border rounded py-2 px-2 text-sm font-medium ${
                    place === prefText ? "bg-indigo-600 text-white" : "bg-yellow-50 border-yellow-300"
                  }`}
                >
                  📌 {prefText} (customer's choice)
                </button>
              )}
              {PLACES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlace(p)}
                  className={`border rounded py-2 px-2 text-sm ${
                    place === p ? "bg-indigo-600 text-white" : "bg-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <input
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Or type, e.g. With neighbour at no. 12"
              className="w-full border rounded px-3 py-2 mt-3"
            />
          </div>

          {error && <p className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</p>}

          <button
            disabled={saving}
            className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
          >
            {saving ? "Uploading..." : "✅ Confirm delivery"}
          </button>
        </form>
      )}
    </div>
  );
};

export default DeliverParcel;