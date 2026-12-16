const homePath=(role)=>{
    if(role==="admin") return "/admin";
    if(role==="driver") return "/driver";
    return "/my-parcels";
};
export default homePath;