import jwt from "jsonwebtoken";
import User from "../models/User.js";

//must be logged in  

export const protect=async(req ,res ,next)=>{
    try{
        const authHeader=req.headers.authorization;
        if(!authHeader || !authHeader.startsWith("Bearer ")){
            return res.status(401).json({
                message:"Not logged in "
            });
        }

        const token=authHeader.split(" ")[1];
        const decoded=jwt.verify(token, process.env.JWT_SECRET);

        const user=await User.findById(decoded.id);
        if(!user || !user.isActive){
            return res.status(401).json({
                message:"User not found or disabled"
            });
        }
        req.user=user;
        next();
    }catch(error){
        res.status(401).json({
            message:"Invalid or expired token"
        });
    }
};

//must have one of these roles  
export const allowRoles=(...roles)=>{
    return (req ,res ,next)=>{
        if(!roles.includes(req.user.role)){
            return res.status(403).json({
                message:"You do not have permission"
            });
        }
        next();
    };
};