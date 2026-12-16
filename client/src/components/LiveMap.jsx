import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// emoji pins (no image files needed)
const emojiIcon = (emoji) =>
  L.divIcon({
    html: `<div style="font-size:30px;line-height:30px">${emoji}</div>`,
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

const vanIcon = emojiIcon("🚚");
const homeIcon = emojiIcon("🏠");

// keeps the van and the house both in view as the van moves
const FitBounds = ({ van, home }) => {
  const map = useMap();

  useEffect(() => {
    const points = [van, home].filter(Boolean).map((p) => [p.lat, p.lng]);
    if (points.length === 2) {
      map.fitBounds(points, { padding: [50, 50], maxZoom: 15 });
    } else if (points.length === 1) {
      map.setView(points[0], 14);
    }
  }, [van?.lat, van?.lng, home?.lat, home?.lng]);

  return null;
};

const LiveMap = ({ van, home }) => {
  const start = van || home || { lat: 53.48, lng: -2.24 };

  return (
    <MapContainer
      center={[start.lat, start.lng]}
      zoom={13}
      scrollWheelZoom={false}
      className="h-72 w-full rounded-lg z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {home && (
        <Marker position={[home.lat, home.lng]} icon={homeIcon}>
          <Popup>Your area</Popup>
        </Marker>
      )}

      {van && (
        <Marker position={[van.lat, van.lng]} icon={vanIcon}>
          <Popup>Your driver</Popup>
        </Marker>
      )}

      <FitBounds van={van} home={home} />
    </MapContainer>
  );
};

export default LiveMap;