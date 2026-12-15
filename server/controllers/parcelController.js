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
