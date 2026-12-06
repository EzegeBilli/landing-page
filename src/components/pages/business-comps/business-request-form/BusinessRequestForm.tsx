import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ImagePlus, Trash2, X } from "lucide-react";
import Loader from "../../../ui/loader/Loader";
import { useAuth } from "../../../../context/auth/useAuth";
import {
  businessKeys,
  imageFileProblem,
  IMAGE_TYPES,
  MAX_REQUEST_MESSAGE,
  requestFieldErrors,
  sendBusinessRequest,
  uploadImage,
  type Business,
  type BusinessCategory,
  type BusinessRequestDetails,
  type BusinessRequestType,
} from "../../../../api/businesses";
import styles from "./BusinessRequestForm.module.css";

export type RequestFormMode =
  | { type: "new_listing" }
  | { type: "update_listing" | "remove_listing"; business: Business };

interface Props {
  mode: RequestFormMode;
  categories: BusinessCategory[];
  onClose: () => void;
}

type DetailField = Exclude<keyof BusinessRequestDetails, "logo" | "coverImage">;

const detailsFrom = (business?: Business): Record<DetailField, string> => ({
  businessName: business?.businessName ?? "",
  category: business?.category ?? "",
  location: business?.location ?? "",
  description: business?.description ?? "",
  phone: business?.phone ?? "",
  email: business?.email ?? "",
  website: business?.website ?? "",
});

const SUCCESS_TEXT = "Request sent. An admin will review it and get back to you. You can track it under My business requests on your profile.";

/** Modal form for members to ask the admins to add, update or remove a listing. */
export default function BusinessRequestForm({ mode, categories, onClose }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const titleId = useId();
  const business = mode.type === "new_listing" ? undefined : mode.business;
  const original = detailsFrom(business);

  const [type, setType] = useState<BusinessRequestType>(mode.type);
  const [details, setDetails] = useState(original);
  const [message, setMessage] = useState("");
  const [logo, setLogo] = useState<string>();
  const [cover, setCover] = useState<string>();
  const [uploading, setUploading] = useState({ logo: false, cover: false });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const send = useMutation({ mutationFn: sendBusinessRequest, retry: false });
  const busy = send.isPending || uploading.logo || uploading.cover;

  // Close with Escape unless a request is in flight.
  const busyRef = useRef(busy);
  useEffect(() => { busyRef.current = busy; }, [busy]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busyRef.current) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const close = () => { if (!busy) onClose(); };
  const setField = (field: DetailField, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const buildDetails = (): BusinessRequestDetails | undefined => {
    if (type === "remove_listing") return undefined;
    const result: BusinessRequestDetails = {};
    (Object.keys(details) as DetailField[]).forEach((field) => {
      const value = details[field].trim();
      // For updates, send only what changed so the admins see exactly what to edit.
      if (value && (type === "new_listing" || value !== original[field].trim())) result[field] = value;
    });
    if (logo) result.logo = logo;
    if (cover) result.coverImage = cover;
    return Object.keys(result).length ? result : undefined;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const text = message.trim();
    if (!text) {
      setFieldErrors({ message: "Please add a message for the admin team." });
      return;
    }
    const requestDetails = buildDetails();
    setFieldErrors({});
    setFormError("");
    send.mutate(
      { type, businessId: business?.id, message: text, details: requestDetails },
      {
        onSuccess: () => {
          if (user) void queryClient.invalidateQueries({ queryKey: businessKeys.myRequests(user.id) });
        },
        onError: (error) => {
          const errors = requestFieldErrors(error);
          setFieldErrors(errors);
          setFormError(error instanceof Error ? error.message : "Could not send your request. Please try again.");
        },
      },
    );
  };

  const error = (field: string) =>
    fieldErrors[field] ? <p className={styles.fieldError} id={`${titleId}-${field}-error`}>{fieldErrors[field]}</p> : null;
  const describedBy = (field: string) => (fieldErrors[field] ? `${titleId}-${field}-error` : undefined);

  const heading = type === "new_listing"
    ? "Request a listing"
    : type === "update_listing" ? "Request an update" : "Request removal";

  return (
    <div className={styles.overlay} onClick={close}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.close} onClick={close} disabled={busy} aria-label="Close">
          <X size={20} />
        </button>

        {send.isSuccess ? (
          <div className={styles.success} role="status">
            <CheckCircle2 size={40} aria-hidden="true" />
            <h2 id={titleId}>Request sent</h2>
            <p>{SUCCESS_TEXT}</p>
            <div className={styles.actions}>
              <Link to="/profile" className={styles.secondaryBtn}>Go to my profile</Link>
              <button type="button" className={styles.submitBtn} onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <h2 id={titleId}>{heading}</h2>
            <p className={styles.intro}>
              {business
                ? <>About <strong>{business.businessName}</strong>. The admin team will review your request.</>
                : "Tell us about your business. The admin team reviews every request before a listing is published."}
            </p>

            <form className={styles.form} onSubmit={handleSubmit}>
              {business && (
                <fieldset className={styles.choice}>
                  <legend>What do you need?</legend>
                  <label>
                    <input type="radio" name="type" checked={type === "update_listing"} onChange={() => setType("update_listing")} />
                    Update this listing
                  </label>
                  <label>
                    <input type="radio" name="type" checked={type === "remove_listing"} onChange={() => setType("remove_listing")} />
                    Remove this listing
                  </label>
                </fieldset>
              )}

              {type !== "remove_listing" && (
                <>
                  {type === "update_listing" && (
                    <p className={styles.hint}>Change only the fields that need updating. Unchanged fields aren't sent.</p>
                  )}
                  <div className={styles.field}>
                    <label htmlFor={`${titleId}-name`}>Business name</label>
                    <input id={`${titleId}-name`} required={type === "new_listing"} value={details.businessName}
                      onChange={(e) => setField("businessName", e.target.value)} aria-describedby={describedBy("businessName")} />
                    {error("businessName")}
                  </div>

                  <div className={styles.row}>
                    <div className={styles.field}>
                      <label htmlFor={`${titleId}-category`}>Category</label>
                      <select id={`${titleId}-category`} required={type === "new_listing"} value={details.category}
                        onChange={(e) => setField("category", e.target.value)} aria-describedby={describedBy("category")}>
                        <option value="">{categories.length ? "Select a category" : "Categories unavailable"}</option>
                        {details.category && !categories.some((c) => c.value === details.category) && (
                          <option value={details.category}>{details.category}</option>
                        )}
                        {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                      {error("category")}
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`${titleId}-location`}>Location</label>
                      <input id={`${titleId}-location`} required={type === "new_listing"} value={details.location}
                        placeholder="e.g. Warri, Delta State"
                        onChange={(e) => setField("location", e.target.value)} aria-describedby={describedBy("location")} />
                      {error("location")}
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`${titleId}-description`}>Description</label>
                    <textarea id={`${titleId}-description`} rows={4} required={type === "new_listing"} value={details.description}
                      onChange={(e) => setField("description", e.target.value)} aria-describedby={describedBy("description")} />
                    {error("description")}
                  </div>

                  <div className={styles.row}>
                    <div className={styles.field}>
                      <label htmlFor={`${titleId}-phone`}>Phone (optional)</label>
                      <input id={`${titleId}-phone`} type="tel" value={details.phone}
                        onChange={(e) => setField("phone", e.target.value)} aria-describedby={describedBy("phone")} />
                      {error("phone")}
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`${titleId}-email`}>Email (optional)</label>
                      <input id={`${titleId}-email`} type="email" value={details.email}
                        onChange={(e) => setField("email", e.target.value)} aria-describedby={describedBy("email")} />
                      {error("email")}
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`${titleId}-website`}>Website (optional)</label>
                    <input id={`${titleId}-website`} value={details.website} placeholder="yourbusiness.com"
                      onChange={(e) => setField("website", e.target.value)} aria-describedby={describedBy("website")} />
                    {error("website")}
                  </div>
                  <p className={styles.hint}>Phone, email and website will be shown publicly once your listing is published.</p>

                  <div className={styles.row}>
                    <ImageUpload label="Logo (optional)" error={fieldErrors.logo} onUploading={(value) => setUploading((u) => ({ ...u, logo: value }))}
                      onChange={setLogo} />
                    <ImageUpload label="Cover image (optional)" error={fieldErrors.coverImage} onUploading={(value) => setUploading((u) => ({ ...u, cover: value }))}
                      onChange={setCover} />
                  </div>
                </>
              )}

              <div className={styles.field}>
                <label htmlFor={`${titleId}-message`}>Message to the admin team</label>
                <textarea id={`${titleId}-message`} rows={3} required maxLength={MAX_REQUEST_MESSAGE} value={message}
                  placeholder={type === "remove_listing" ? "Why should this listing be removed?" : "Anything the admins should know"}
                  onChange={(e) => { setMessage(e.target.value); setFieldErrors((f) => ({ ...f, message: "" })); }}
                  aria-describedby={describedBy("message")} />
                <p className={styles.counter}>{message.length}/{MAX_REQUEST_MESSAGE}</p>
                {error("message")}
              </div>

              {formError && <p className={styles.formError} role="alert">{formError}</p>}

              <div className={styles.actions}>
                <button type="button" className={styles.cancelBtn} onClick={close} disabled={busy}>Cancel</button>
                <button type="submit" className={styles.submitBtn} disabled={busy}>
                  {send.isPending ? <Loader inline label="Sending…" /> : "Send request"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

interface ImageUploadProps {
  label: string;
  error?: string;
  onChange: (url: string | undefined) => void;
  onUploading: (uploading: boolean) => void;
}

/** Picks an image, checks type and size, previews it and uploads it straight away. */
function ImageUpload({ label, error, onChange, onUploading }: ImageUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  const [status, setStatus] = useState<"idle" | "uploading" | "done">("idle");
  const [problem, setProblem] = useState("");
  const attempt = useRef(0);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const clear = () => {
    attempt.current += 1;
    setPreview(undefined);
    setStatus("idle");
    setProblem("");
    onChange(undefined);
    onUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const reason = imageFileProblem(file);
    if (reason) {
      setProblem(reason);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    const current = ++attempt.current;
    setProblem("");
    setPreview(URL.createObjectURL(file));
    setStatus("uploading");
    onChange(undefined);
    onUploading(true);
    try {
      const url = await uploadImage(file);
      if (current !== attempt.current) return;
      onChange(url);
      setStatus("done");
    } catch (uploadError) {
      if (current !== attempt.current) return;
      setProblem(uploadError instanceof Error ? uploadError.message : "Upload failed. Please try again.");
      setStatus("idle");
      setPreview(undefined);
    } finally {
      if (current === attempt.current) onUploading(false);
    }
  };

  const message = problem || error;
  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>{label}</label>
      <div className={styles.upload}>
        {preview ? (
          <img src={preview} alt="" className={styles.preview} />
        ) : (
          <span className={styles.previewEmpty} aria-hidden="true"><ImagePlus size={22} /></span>
        )}
        <div className={styles.uploadControls}>
          <input ref={inputRef} id={inputId} type="file" accept={IMAGE_TYPES.join(",")}
            onChange={(e) => void choose(e.target.files?.[0])} disabled={status === "uploading"} />
          {status === "uploading" && <Loader inline label="Uploading…" />}
          {status === "done" && (
            <button type="button" className={styles.removeImage} onClick={clear}>
              <Trash2 size={14} aria-hidden="true" /> Remove
            </button>
          )}
          <span className={styles.uploadHint}>JPG, PNG or WebP, up to 5 MB</span>
        </div>
      </div>
      {message && <p className={styles.fieldError} role="alert">{message}</p>}
    </div>
  );
}
