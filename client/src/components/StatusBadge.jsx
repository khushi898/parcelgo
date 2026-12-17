import { STATUS_LABELS, COLLECTION_LABELS, STATUS_STYLES } from "../utils/status";

const StatusBadge = ({ status, type }) => {
  const labels = type === "collection" ? COLLECTION_LABELS : STATUS_LABELS;

  return (
    <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status]}`}>
      {labels[status]}
    </span>
  );
};

export default StatusBadge;