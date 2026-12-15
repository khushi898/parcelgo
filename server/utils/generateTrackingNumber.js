const generateTrackingNumber=()=>{
    const random=Math.floor(10000000 +Math.random()*90000000);
    return `PG${random}`;
};
export default generateTrackingNumber;