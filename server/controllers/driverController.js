import Parcel from "../models/Parcel.js";
import dayRange from "../utils/dayRange.js";
import uploadImage from "../utils/uploadImage.js";
import notifyParcelChange from "../utils/notify.js";

// the only changes a driver can tap by hand — everything else needs a scan
const NEXT_STATUS = {
  out_for_delivery: ["failed"],
  failed: ["out_for_delivery"], // try again
};

const sameCode = (a, b) =>
  String(a || "").trim().toUpperCase() === String(b || "").trim().toUpperCase();

const todayRange = () => dayRange(new Date());

// GET /api/driver/parcels?date=2026-12-17  (no date = today)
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

    const deliveries = parcels.filter((p) => p.type === "delivery");

    res.json({
      date: start,
      total: parcels.length,
      stops: new Set(parcels.map((p) => p.stopNumber)).size,
      deliveries: deliveries.length,
      collections: parcels.length - deliveries.length,
      delivered: deliveries.filter((p) => p.status === "delivered").length,
      toLoad: deliveries.filter((p) => !p.loadedAt && p.status !== "delivered").length,
      routeStarted: parcels.some((p) =>
        ["out_for_delivery", "delivered", "failed", "collected"].includes(p.status)
      ),
      parcels,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/driver/parcels/scan/:trackingNumber  (just look a parcel up)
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

// POST /api/driver/scan   body: { trackingNumber, action: "load" | "collect" | "unload" }
export const scanAction = async (req, res) => {
  try {
    const { trackingNumber, action } = req.body || {};

    if (!trackingNumber || !["load", "collect", "unload"].includes(action)) {
      return res.status(400).json({ message: "trackingNumber and action (load, collect or unload) are required" });
    }

    const parcel = await Parcel.findOne({ trackingNumber: trackingNumber.trim().toUpperCase() });

    if (!parcel || !parcel.driver || !parcel.driver.equals(req.user._id)) {
      return res.status(404).json({ message: "❌ Not on your route — put this parcel aside" });
    }

    const { start, end } = todayRange();
    const isToday = parcel.deliveryDate >= start && parcel.deliveryDate <= end;

    let status;
    let note;

    // 1. LOAD — at the depot, scan deliveries onto the van
    if (action === "load") {
      if (parcel.type !== "delivery") {
        return res.status(400).json({ message: "This is a collection — nothing to load" });
      }
      if (!isToday) {
        return res.status(400).json({ message: "This parcel is for another day — leave it at the depot" });
      }
      if (parcel.loadedAt) {
        return res.status(400).json({ message: "Already loaded ✅" });
      }
      if (!["created", "at_depot"].includes(parcel.status)) {
        return res.status(400).json({ message: `Can't load a parcel that is ${parcel.status}` });
      }
      parcel.loadedAt = new Date();
      status = "loaded";
      note = "Loaded onto the van at the depot";
    }

    // 2. COLLECT — at the customer's door, scan their parcel into the van
    if (action === "collect") {
      if (parcel.type !== "collection") {
        return res.status(400).json({ message: "This is a delivery, not a collection" });
      }
      if (parcel.status !== "out_for_delivery") {
        return res.status(400).json({ message: "Start your route before collecting" });
      }
      status = "collected";
      note = "Collected from the customer and put in the van";
    }

    // 3. UNLOAD — back at the depot: collections and failed deliveries come off the van
    if (action === "unload") {
      if (!["collected", "failed"].includes(parcel.status)) {
        return res.status(400).json({ message: "Only collections and failed deliveries are unloaded" });
      }
      status = "at_depot";
      note = parcel.type === "collection" ? "Unloaded at the depot" : "Back at the depot after a failed delivery";
      parcel.loadedAt = null;
    }

    parcel.status = status;
    parcel.statusHistory.push({ status, note, by: req.user._id });
    await parcel.save();
    notifyParcelChange(req, parcel);

    res.json({ message: note, parcel });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/driver/start-route — only when EVERY delivery is loaded
export const startRoute = async (req, res) => {
  try {
    const { start, end } = todayRange();
    const today = { driver: req.user._id, deliveryDate: { $gte: start, $lte: end } };

    const notLoaded = await Parcel.countDocuments({
      ...today,
      type: "delivery",
      loadedAt: null,
      status: { $ne: "delivered" },
    });

    if (notLoaded > 0) {
      return res.status(400).json({
        message: `${notLoaded} parcel(s) not loaded yet — scan them all onto the van first`,
      });
    }

    const toStart = await Parcel.find({
      ...today,
      $or: [
        { type: "delivery", status: "loaded" },
        { type: "collection", status: "created" },
      ],
    });

    if (toStart.length === 0) {
      return res.status(400).json({ message: "Nothing to start — your route is empty or already started" });
    }

    for (const parcel of toStart) {
      parcel.status = "out_for_delivery";
      parcel.statusHistory.push({
        status: "out_for_delivery",
        note: parcel.type === "collection" ? "Driver is on the way to collect" : "Out for delivery",
        by: req.user._id,
      });
      await parcel.save();
      notifyParcelChange(req, parcel);
    }

    res.json({ message: `Route started — ${toStart.length} job(s) on the way`, count: toStart.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/driver/parcels/:id/status   body: { status, note }  (failed / try again)
export const updateStatus = async (req, res) => {
  try {
    const { status, note } = req.body || {};

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const parcel = await Parcel.findOne({ _id: req.params.id, driver: req.user._id });
    if (!parcel) {
      return res.status(404).json({ message: "This parcel is not in your route" });
    }

    const allowed = NEXT_STATUS[parcel.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `Cannot change from ${parcel.status} to ${status} — scan instead` });
    }

    if (status === "failed") {
      if (!note) {
        return res.status(400).json({ message: "Please give a reason" });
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

// PATCH /api/driver/parcels/:id/deliver   form-data: photo, deliveredTo, scanned
export const markDelivered = async (req, res) => {
  try {
    const { deliveredTo, scanned } = req.body || {};

    if (!req.file) {
      return res.status(400).json({ message: "Please take a photo of the delivered parcel" });
    }
    if (!deliveredTo) {
      return res.status(400).json({ message: "Please say where it was left, e.g. Front door" });
    }

    const parcel = await Parcel.findOne({ _id: req.params.id, driver: req.user._id });
    if (!parcel) {
      return res.status(404).json({ message: "This parcel is not in your route" });
    }
    if (parcel.type !== "delivery") {
      return res.status(400).json({ message: "Collections are scanned in, not delivered" });
    }
    if (parcel.status !== "out_for_delivery") {
      return res.status(400).json({ message: "Parcel must be out for delivery first" });
    }

    // the handover scan must match this parcel
    if (!sameCode(scanned, parcel.trackingNumber)) {
      return res.status(400).json({ message: "Scan the parcel before handing it over — the code doesn't match" });
    }

    const photoUrl = await uploadImage(req.file.buffer);

    parcel.status = "delivered";
    parcel.proofPhoto = photoUrl;
    parcel.deliveredTo = deliveredTo;
    parcel.statusHistory.push({
      status: "delivered",
      note: `Delivered to: ${deliveredTo}`,
      by: req.user._id,
    });

    await parcel.save();
    notifyParcelChange(req, parcel);
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};