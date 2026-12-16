import "dotenv/config";
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGO_URI);

// use the raw collection so Mongoose doesn't fill in "now"
const parcels = mongoose.connection.collection("parcels");
const all = await parcels.find().toArray();

let fixed = 0;

for (const p of all) {
  let changed = false;

  const history = (p.statusHistory || []).map((h) => {
    if (!h.at && h.createdAt) {
      changed = true;
      return { ...h, at: h.createdAt };
    }
    return h;
  });

  if (changed) {
    await parcels.updateOne({ _id: p._id }, { $set: { statusHistory: history } });
    fixed++;
  }
}

console.log(`Fixed ${fixed} parcels`);
await mongoose.disconnect();