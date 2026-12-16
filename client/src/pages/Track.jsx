import { useParams } from "react-router-dom";

const Track=()=>{
    const {trackingNumber}=useParams();

    return(
        <div className="max-w-xl mx-auto px-4 py-10">
            <h1 className="text-2xl font-bold">Tracking {trackingNumber}</h1>  
            <p className="text-gray-600 mt-2">Tracking details coming in Step 16</p>
        </div>
    )
}
export default Track;