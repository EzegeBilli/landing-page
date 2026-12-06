import { toast } from "../../../toast/toast";
import type { SpotlightPerson } from "../../../../types";

/** The public link to an honoree's full spotlight page. */
export const spotlightUrl = (person: SpotlightPerson) =>
  `${window.location.origin}/spotlight/${person.slug}`;

/** Opens the phone's share sheet where available; otherwise copies the link. */
export async function shareSpotlight(person: SpotlightPerson) {
  const url = spotlightUrl(person);
  const title = `${person.type} of the Month${person.name ? `: ${person.name}` : ""} | NMU Alumni Network`;
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // Closed the share sheet.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied. Paste it anywhere to share.");
  } catch {
    toast.error(`Couldn't copy automatically. Share this link: ${url}`);
  }
}
