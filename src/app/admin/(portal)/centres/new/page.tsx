import Link from "@/components/ui/Link";
import { ArrowLeft } from "lucide-react";
import CentreForm from "@/components/admin/CentreForm";
import { saveCentreAction } from "@/app/admin/centres/actions";

export default function NewCentrePage() {
  return (
    <div className="w-full max-w-5xl">
      <Link
        href="/admin/centres"
        className="text-subtle flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg mt-3 text-2xl font-bold tracking-tight md:text-3xl">Add a centre</h1>
      <p className="text-subtle mt-1 mb-6 text-[15px]">
        Learners see the address, the distance from them and a Google Maps link.
      </p>
      <CentreForm
        action={saveCentreAction.bind(null, null)}
        initial={{}}
        submitLabel="Add centre"
      />
    </div>
  );
}
