import { redirect } from "next/navigation";

// Any URL that matches no page goes to the home page. Pages that exist but whose
// record is gone (a closed job, a wrong booking code) still show not-found.tsx.
export default function MissingPage() {
  redirect("/");
}
