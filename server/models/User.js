import mongoose from "mongoose";
const userSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true
    },
    password:{
        type:String,
        required:true,
        minlength:6,
        select:false
    },
    phone:{
        type:String,
        trim:true
    },
    role:{
        type:String,
        enum:["admin","driver","customer"],
        default:"customer",
    },
    vehicleReg:{    // only for driver
        type:String,
        trim:true
    },
    isActive:{
        type:Boolean,
        default:true
    },
    lastLocation:{
        lat:Number,
        lng:Number,
        at:Date,
    },
    
},
{timestamps:true}
);

const User=mongoose.model("User",userSchema);
export default User;
