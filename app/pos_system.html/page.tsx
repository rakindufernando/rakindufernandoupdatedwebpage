import { permanentRedirect } from "next/navigation";
import { posSystemPath } from "../lib/project-routes";

export default function LegacyPOSPage() {
  permanentRedirect(posSystemPath);
}
