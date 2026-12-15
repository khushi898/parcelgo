const getLocation=async(postcode)=>{
    try{
        const response=await fetch(
            `https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`
        );

        const data=await response.json();
        if(data.status !==200) return null;
        return {lat:data.result.latitude,lng:data.result.longitude};
    }catch(error){
        return null;
    }
};
export default getLocation;