const notifyParcelChange = (req, parcel) => {
  const io = req.app.get("io");
  if (!io) return;

  io.to(`parcel:${parcel.trackingNumber}`).emit("parcel:updated"); // this parcel's tracking page
  if (parcel.driver) io.to(`driver:${parcel.driver}`).emit("route:updated"); // "stops away" changes
  io.to("admins").emit("parcels:updated"); // admin pages
};

export default notifyParcelChange;