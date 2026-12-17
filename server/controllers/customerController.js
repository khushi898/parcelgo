import Parcel from "../models/Parcel.js";

//get /api/customer/parcels  

export const getMyParcels=async(req ,res)=>{
    try{
        const parcels=await Parcel.find({
            $or:[{customer:req.user._id},{"recipient.email":req.user.email}],
        })
        .select("-statusHistory")
        .populate("driver","name")
        .sort({createdAt:-1});

        res.json(parcels);
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
};

//patch /api/customer/parcels/:id/preference  

export const setPreference=async(req ,res)=>{
    try{
        const {option,note}=req.body || {};
        if(!["none","safe_place","neighbour"].includes(option)){
            return res.status(400).json({
                message:"Option must be none, safe_place or neighbour"
            });
        }
        if(option !=="none" && !note){
            return res.status(400).json({
                message:"Please add details,e.g. 'Behind the green bin' or 'No. 12'",
            });
        }

        const parcel=await Parcel.findOne({
            _id:req.params.id,
            $or:[{customer:req.user._id},{"recipient.email":req.user.email}],
        });
        if(!parcel){
            return res.status(404).json({
                message:"Parcel not found"
            });
        }
        //can only change before the driver set off 
       if(parcel.type !=="delivery" || !["created","loaded","at_depot"].includes(parcel.status)){
            return res.status(400).json({
                message:"Too late to changw - your parcel is already out for delivery or finished",
            });
        }

        parcel.preference={option,note:option==="none" ? "":note };
        parcel.customer=req.user._id;  

        const label={ none:"No preference",safe_place:"Safe place",neighbour:"Neighbour"}
        parcel.statusHistory.push({
            status:parcel.status,
            note:`Delivery preference: ${label[option]}${note && option !=="none" ? `-${note}`:""}`,
            by:req.user._id,
        });
        await parcel.save();
        res.json(parcel);
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
};
