import Parcel from "../models/Parcel.js";
import dayRange from "../utils/dayRange.js";
import uploadImage from "../utils/uploadImage.js";
import notifyParcelChange from "../utils/notify.js";

// which status can come next
const NEXT_STATUS = {
  created: ["collected"],
  collected: ["at_depot", "out_for_delivery"],
  at_depot: ["out_for_delivery"],
  out_for_delivery: ["failed"], // "delivered" comes in Step 7 (needs a photo)
  failed: ["out_for_delivery", "returned"],
};

// GET /api/driver/parcels?date=2026-12-16  (no date = today)
export const getMyParcels = async (req, res) => {
  try {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const { start, end } = dayRange(date);

    const parcels = await Parcel.find({
      driver: req.user._id,
      deliveryDate: { $gte: start, $lte: end },
    })
      .select("-statusHistory")
      .sort({ stopNumber: 1 });

    res.json({
      date: start,
      total: parcels.length,
      delivered: parcels.filter((p) => p.status === "delivered").length,
      parcels,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/driver/parcels/scan/:trackingNumber  (used by the QR scanner later)
export const scanParcel = async (req, res) => {
  try {
    const parcel = await Parcel.findOne({
      trackingNumber: req.params.trackingNumber.toUpperCase(),
      driver: req.user._id,
    });

    if (!parcel) {
      return res.status(404).json({ message: "This parcel is not in your route" });
    }
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/driver/parcels/:id/status   body: { status, note }
export const updateStatus = async (req, res) => {
  try {
    const { status, note } = req.body || {};

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    // driver can only update their own parcels
    const parcel = await Parcel.findOne({ _id: req.params.id, driver: req.user._id });
    if (!parcel) {
      return res.status(404).json({ message: "This parcel is not in your route" });
    }

    const allowed = NEXT_STATUS[parcel.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        message: `Cannot change from ${parcel.status} to ${status}`,
      });
    }

    if (status === "failed") {
      if (!note) {
        return res.status(400).json({ message: "Please give a reason for the failed delivery" });
      }
      parcel.failedReason = note;
    }

    parcel.status = status;
    parcel.statusHistory.push({ status, note: note || "", by: req.user._id });

    await parcel.save();
    notifyParcelChange(req, parcel);
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//patch /api/driver/parcels/:id/deliver  
export const markDelivered=async(req ,res)=>{
    try{
        const {deliveredTo}=req.body || {};
        if(!req.file){
            return res.status(400).json({
                message:"Please take a photo of the delivered parcel"
            });
        }
        if(!deliveredTo){
            return res.status(400).json({
                message:"Please say where it was left, e.g. Front door"
            });
        }

        const parcel=await Parcel.findOne({
            _id:req.params.id,
            driver:req.user._id
        });
        if(!parcel){
            return res.status(404).json({
                message:"This parcel is not in your route"
            });
        }
        if(parcel.status !=="out_for_delivery"){
            return res.status(400).json({
                message:"Parcel must be out for delivery first"
            });
        }

        const photoUrl=await uploadImage(req.file.buffer);

        parcel.status="delivered";
        parcel.proofPhoto=photoUrl,
        parcel.deliveredTo=deliveredTo;
        parcel.statusHistory.push({
            status:"delivered",
            note:`Delivered to: ${deliveredTo}`,
            by:req.user._id,
        });

        await parcel.save();
        notifyParcelChange(req, parcel);
        res.json(parcel);
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
};