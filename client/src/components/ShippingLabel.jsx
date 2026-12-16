import QRCode from "react-qr-code";

const ShippingLabel = ({ parcel }) => {
  return (
    <div className="bg-white border-2 border-black p-4 w-full max-w-sm">
      <div className="flex justify-between items-center border-b-2 border-black pb-2 mb-3">
        <span className="text-xl font-bold">📦 ParcelGo</span>
        <span className="text-sm font-bold uppercase">{parcel.size}</span>
      </div>

      <div className="flex justify-center my-3">
        <QRCode value={parcel.trackingNumber} size={140} />
      </div>

      <p className="text-center font-mono text-2xl font-bold tracking-widest mb-3">
        {parcel.trackingNumber}
      </p>

      <div className="border-t-2 border-black pt-2">
        <p className="text-xs font-bold">DELIVER TO</p>
        <p className="font-bold text-lg">{parcel.recipient.name}</p>
        <p>{parcel.recipient.address}</p>
        <p>{parcel.recipient.city}</p>
        <p className="font-bold text-xl">{parcel.recipient.postcode}</p>
      </div>

      <div className="border-t-2 border-black pt-2 mt-2 text-sm flex justify-between">
        <span>From: {parcel.sender.name}</span>
        <span>{parcel.weightKg} kg</span>
      </div>
    </div>
  );
};

export default ShippingLabel;