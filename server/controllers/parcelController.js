import Parcel from "../models/Parcel.js";
import User from "../models/User.js";

import getLocation from "../utils/getLocation.js";

//post  /api/parcels  
export const createParcel=async(req ,res)=>{
    try{
        const {sender,recipient,weightKg,size,deliveryDate}=req.body;

        if(
            !sender?.name ||
            !recipient?.name ||
            !recipient?.address ||
            !recipient?.city ||
            !recipient?.postcode
        ){
            return res.status(400).json({
                message:"Sender name and recipient name,address,city and postcode are required",

            });
        }

        const location=await getLocation(recipient.postcode);
        if(!location){
            return res.status(400).json({
                message:"Invalid UK postcode"
            });
        }

        //if recipient already has customer acc,link the parcel to them  
        let customer=null;
        if(recipient.email){
            const user=await User.findOne({
                email:recipient.email.toLowerCase(),
                role:"customer",
            });
            if(user) customer=user._id;
        }

        const parcel=await Parcel.create({
            sender,
            recipient,
            location,
            customer,
            weightKg,
            size,
            deliveryDate,
            statusHistory:[{status:"created",note:"Parcel created",by:req.user._id}],
       });
       res.status(201).json(parcel);
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
};

//get /api/parcels    (admin)
export const getParcels=async(req ,res)=>{
    try{
        const {status,search}=req.query;

        const filter={};
        if(status) filter.status=status;
        if(search) filter.trackingNumber=search.toUpperCase();

        const parcels=await Parcel.find(filter)
        .populate("driver","name phone")
        .sort({createdAt:-1});

        res.json(parcels);    
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
};
// GET /api/parcels/:id  (admin)
export const getParcelById = async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
      .populate("driver", "name phone vehicleReg")
      .populate("customer", "name email");

    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/parcels/:id/assign  (admin)  body: { driverId, deliveryDate }
export const assignDriver = async (req, res) => {
  try {
    const { driverId, deliveryDate } = req.body;

    if (!driverId || !deliveryDate) {
      return res.status(400).json({ message: "driverId and deliveryDate are required" });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    if (["delivered", "returned"].includes(parcel.status)) {
      return res.status(400).json({ message: `Parcel is already ${parcel.status}` });
    }

    const driver = await User.findById(driverId);
    if (!driver || driver.role !== "driver" || !driver.isActive) {
      return res.status(400).json({ message: "Driver not found or not active" });
    }

    // stop number = how many parcels this driver already has that day + 1
    const day = new Date(deliveryDate);
    const start = new Date(day.setHours(0, 0, 0, 0));
    const end = new Date(day.setHours(23, 59, 59, 999));

    const count = await Parcel.countDocuments({
      driver: driverId,
      deliveryDate: { $gte: start, $lte: end },
      _id: { $ne: parcel._id },
    });

    parcel.driver = driverId;
    parcel.deliveryDate = start;
    parcel.stopNumber = count + 1;
    parcel.statusHistory.push({
      status: parcel.status,
      note: `Assigned to driver ${driver.name}`,
      by: req.user._id,
    });

    await parcel.save();
    res.json(parcel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/parcels/:id  (admin) — only before it's collected
export const deleteParcel = async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: "Parcel not found" });
    }
    if (parcel.status !== "created") {
      return res.status(400).json({ message: "Only parcels not yet collected can be deleted" });
    }

    await parcel.deleteOne();
    res.json({ message: "Parcel deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};