import Parcel from "../models/Parcel.js";
import dayRange from "../utils/dayRange.js";

const STATUS_TEXT = {
  created: "We've got your parcel details",
  collected: "Your parcel has been collected",
  at_depot: "Your parcel is at our depot",
  out_for_delivery: "Your parcel is out for delivery",
  delivered: "Your parcel has been delivered",
  failed: "We tried to deliver your parcel",
  returned: "Your parcel is being returned to the sender",
  loaded:"Your parcel is loaded on the van"
};
const COLLECTION_TEXT={
    created: "Your collection is booked",
    out_for_delivery: "Our driver is on the way to collect",
  collected: "We have collected your parcel",
  at_depot: "Your parcel is at our depot",
  failed: "We couldn't collect your parcel",
 
}

const firstName = (name) => (name ? name.split(" ")[0] : "");

// GET /api/track/:trackingNumber   (public, no login)
export const trackParcel = async (req, res) => {
  try {
    const parcel = await Parcel.findOne({
      trackingNumber: req.params.trackingNumber.toUpperCase(),
    }).populate("driver", "name");

    if (!parcel) {
      return res.status(404).json({ message: "No parcel found with this tracking number" });
    }

    // how many stops before this one the driver still has to do
    let stopsAway = null;
    if (parcel.status === "out_for_delivery" && parcel.driver) {
      const { start, end } = dayRange(parcel.deliveryDate);
      stopsAway = await Parcel.countDocuments({
        driver: parcel.driver._id,
        deliveryDate: { $gte: start, $lte: end },
        stopNumber: { $lt: parcel.stopNumber },
        status: { $in: ["collected", "at_depot", "out_for_delivery"] },
      });
    }

    res.json({
      trackingNumber: parcel.trackingNumber,
      status: parcel.status,
      type:parcel.type,
      statusText:(parcel.type==="collection" ? COLLECTION_TEXT:STATUS_TEXT)[parcel.status],
      sender: parcel.sender.name,
      recipient: {
        firstName: firstName(parcel.recipient.name),
        city: parcel.recipient.city,
        postcodeArea: parcel.recipient.postcode.split(" ")[0],
      },
      deliveryDate: parcel.deliveryDate,
      driverName: parcel.driver ? firstName(parcel.driver.name) : null,
      stopsAway,
      destination:parcel.location?.lat 
      ?{
        lat:Math.round(parcel.location.lat*100)/100,
        lng:Math.round(parcel.location.lng *100)/100,
      }
      :null,
      preference: parcel.preference,
      deliveredTo: parcel.status === "delivered" ? parcel.deliveredTo : null,
      proofPhoto: parcel.status === "delivered" ? parcel.proofPhoto : null,
      failedReason: parcel.status === "failed" ? parcel.failedReason : null,
      timeline: parcel.statusHistory
        .map((item) => ({ status: item.status, note: item.note, at: item.at }))
        .reverse(),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};