import {v2 as cloudinary} from "cloudinary";

const uploadImage=(fileBuffer)=>{
    cloudinary.config({
        cloud_name:process.env.CLOUDINARY_CLOUD_NAME, 
        api_key:process.env.CLOUDINARY_API_KEY, 
        api_secret:process.env.CLOUDINARY_API_SECRET,
    });

    return new Promise((resolve,reject)=>{
         const stream=cloudinary.uploader.upload_stream(
            {folder:"parcelgo/proof"},
            (error,result)=>{
                if(error) reject(error);
                else resolve(result.secure_url);
            }
         );
         stream.end(fileBuffer);
    });
};
export default uploadImage;
