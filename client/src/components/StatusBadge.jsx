import { STATUS_LABELS,STATUS_STYLES } from "../utils/status";

const StatusBadge=({ status })=>{
    return (
        <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status]}`}>
            {STATUS_LABELS[status]}
        </span>
    );
};
export default StatusBadge;