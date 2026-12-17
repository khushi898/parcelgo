export const STATUS_LABELS = {
  created: "Waiting",
  loaded: "Loaded in van",
  collected: "Collected",
  at_depot: "At depot",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  failed: "Failed",
  returned: "Returned",
};

// collections use different words for some statuses
export const COLLECTION_LABELS = {
  ...STATUS_LABELS,
  created: "Booked",
  out_for_delivery: "Collecting",
  collected: "Collected",
};

export const STATUS_STYLES = {
  created: "bg-gray-100 text-gray-700",
  loaded: "bg-indigo-100 text-indigo-700",
  collected: "bg-blue-100 text-blue-700",
  at_depot: "bg-purple-100 text-purple-700",
  out_for_delivery: "bg-yellow-100 text-yellow-800",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  returned: "bg-orange-100 text-orange-700",
};