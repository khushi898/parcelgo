import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

//what we send back  

const userData=(user)=>({
   id:user._id,
   name:user.name,
   email:user.email,
   phone:user.phone,
   role:user.role,
});

//post  /api/auth/register  
export const register=async(req ,res)=>{
    try{
       const {name,email,password,phone}=req.body;
       if(!name || !email || !password){
        return res.status(400).json({
            message:"Name, email and password are required"
        });
       }
       if(password.length<6){
        return res.status(400).json({
            message:"Password must be atleast 6 characters"
        });
       }

       const exists=await User.findOne({
        email:email.toLowerCase()
       });

       if(exists){
        return res.status(409).json({
            message:"Email already registered"
        });
       }

       const hashedPassword=await bcrypt.hash(password,10);
       const user=await User.create({
        name,
        email,
        password:hashedPassword,
        phone,
        role:"customer",
       });

       res.status(201).json({
        token:generateToken(user),
        user:userData(user)
       });
    }catch(error){
       res.status(500).json({
        message:error.message
       });
    }
};

//post  /api/auth/login  

export const login=async(req,res)=>{
    try{
      const {email,password}=req.body;

      if(!email || !password){
        return res.status(400).json({
            message:"Email and password are required"
        });
      }

      const user=await User.findOne({
        email:email.toLowerCase()
      }).select("+password");

      if(!user || !(await bcrypt.compare(password,user.password))){
        return res.status(401).json({
            message:"Invalid email or password"
        });
      }

      if(!user.isActive){
        return res.status(403).json({
            message:"Account is disabled"
        });
      }

      res.json({
        token:generateToken(user),
        user:userData(user)
      });
    }catch(error){
       res.status(500).json({
        message:error.message
       });
    }
};

//get  /api/auth/me  
export const getMe=async(req,res)=>{
    res.json({
        user:userData(req.user)
    });
};