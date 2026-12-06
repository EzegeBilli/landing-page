import Loader from "../../components/ui/loader/Loader";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ClipboardList, Store } from "lucide-react";
import styles from "./Profile.module.css";
import { retryUnlessClientError } from "../../api/mentorship";
import {
  businessKeys,
  getMyBusinessRequests,
  requestStatusLabels,
  requestTypeLabels,
  type BusinessRequestStatus,
} from "../../api/businesses";

const statusTone: Record<BusinessRequestStatus, string> = {
  pending: styles.pending,
  in_progress: styles.inProgress,
  completed: styles.accepted,
  declined: styles.declined,
};

const requestDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
};

interface Props {
  userId: string;
  /** The demo account has no backend session, so it can't have real requests. */
  isDemo: boolean;
}

/** "My business requests": listing requests this member sent to the admins. */
export default function BusinessRequests({ userId, isDemo }: Props) {
  const requests = useQuery({
    queryKey: businessKeys.myRequests(userId),
    queryFn: getMyBusinessRequests,
    enabled: !isDemo,
    retry: retryUnlessClientError,
  });

  return (
    <section className={styles.card} aria-labelledby="business-requests-title">
      <h2 id="business-requests-title"><ClipboardList size={22} aria-hidden="true" /> My business requests</h2>
      {isDemo ? (
        <p className={styles.empty}>Business requests are available to registered members. The demo account can't send them.</p>
      ) : (
        <>
          {requests.isPending && <Loader label="Loading requests…" />}
          {requests.isError && (
            <p className={styles.formError} role="alert">
              {requests.error instanceof Error ? requests.error.message : "Could not load your requests."}{" "}
              <button type="button" className={styles.retryBtn} onClick={() => void requests.refetch()}>Retry</button>
            </p>
          )}
          {requests.isSuccess && (requests.data.length === 0 ? (
            <p className={styles.empty}>You haven't sent any business requests.</p>
          ) : (
            <ul className={styles.requestList}>
              {requests.data.map((request) => {
                const name = request.business?.businessName || request.details?.businessName;
                const date = requestDate(request.createdAt);
                return (
                  <li key={request.id}>
                    <div className={styles.receivedHeader}>
                      <strong>
                        {requestTypeLabels[request.type] ?? "Request"}
                        {name && <span className={styles.requestBusiness}>: {name}</span>}
                      </strong>
                      <span className={`${styles.status} ${statusTone[request.status] ?? styles.pending}`}>
                        {requestStatusLabels[request.status] ?? request.status}
                      </span>
                    </div>
                    {date && <span className={styles.requestDate}>Sent {date}</span>}
                    {request.adminNote?.trim() && (
                      <p className={styles.adminNote}><strong>Admin note:</strong> {request.adminNote.trim()}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}
        </>
      )}
      <Link to="/business-directory" className={styles.sidebarLink}>
        <Store size={15} aria-hidden="true" /> Business Directory
      </Link>
    </section>
  );
}
