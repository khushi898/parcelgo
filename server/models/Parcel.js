import mongoose from "mongoose";
import generateTrackingNumber from "../utils/generateTrackingNumber.js";

export const STATUSES=[
    "created",
    "collected",
    "at_depot",
    "out_for_delivery",
    "delivered",
    "failed",
    "returned",
];

//one entry in the tracking timeline  

const historySchema=new mongoose.Schema(
    {
        status:{
            type:String,
            enum:STATUSES,
            required:true
        },
        note:{
            type:String,
            trim:true
        },
        by:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User"
        },
    },
    {timestamps:true}
);

const parcelSchema=new mongoose.Schema(
    {
        trackingNumber:{
            type:String,
            unique:true,
            default:generateTrackingNumber
        },
        sender:{
            name:{
                type:String,
                required:true,
                trim:true
            },
            phone:{
                type:String,
                trim:true
            },
        },

        recipient:{
                name:{
                type:String,
                required:true,
                trim:true
            },
            email:{
                type:String,
                lowercase:true,
                trim:true
            },
            phone:{
                type:String,
                trim:true
            },
            address:{
                type:String,
                required:true,
                trim:true
            },
            city:{
                type:String,
                required:true,
                trim:true
            },
            postcode:{
                type:String,
                required:true,
                uppercase:true,
                trim:true
            },
        },

        location:{
            lat:Number,
            lng:Number
        },  //for the map.  
        customer:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User",
            default:null
        },
        driver:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User",
            default:null
        },

        weightKg:{
            type:Number,
            default:1
        },
        size:{
            type:String,
            enum:["small","medium","large"],
            default:"small"
        },
        status:{
            type:String,
            enum:STATUSES,
            default:"created"
        },
        deliveryDate:{
            type:Date
        },
        stopNumber:{
            type:Number
        },

        preference:{
            option:{
                type:String,
                enum:["none","safe_place","neighbour"],
                default:"none"
            },
            note:{
                type:String,
                trim:true
            },

        },

        proofPhoto:{
            type:String
        },
        deliveredTo:{
            type:String
        },
        failedReason:{
            type:String
        },
        statusHistory:[historySchema],
    },
    {timestamps:true}
);
const Parcel=mongoose.model("Parcel",parcelSchema);
export default Parcel;