import multer from "multer";

const upload=multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:5*1024*1024},  //5 mb  
    fileFilter:(req ,file ,cb)=>{
        if(file.mimetype.startsWith("image/")){
            cb(null,true);
        }else{
            const error=new Error("Only image files are allowed");
            error.status=400;
            cb(error);
        }
    },
});
export default upload;