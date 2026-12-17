import Parcel from "../models/Parcel.js";

// same address for the same driver on the same day = same stop
const addressKey = (p) =>
  `${p.recipient.address.trim().toLowerCase()}|${p.recipient.postcode.replace(/\s/g, "").toUpperCase()}`;

const getStopNumber = async (parcel, driverId, start, end) => {
  const sameDay = await Parcel.find({
    driver: driverId,
    deliveryDate: { $gte: start, $lte: end },
    _id: { $ne: parcel._id },
  }).select("recipient stopNumber");

  const match = sameDay.find((p) => addressKey(p) === addressKey(parcel));
  if (match) return match.stopNumber; // join the existing stop

  const highest = sameDay.reduce((max, p) => Math.max(max, p.stopNumber || 0), 0);
  return highest + 1; // new stop at the end of the route
};

export default getStopNumber;