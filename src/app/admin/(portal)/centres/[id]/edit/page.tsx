import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "@/components/ui/Link";
import CentreForm from "@/components/admin/CentreForm";
import { requireAdmin } from "@/lib/admin/auth";
import { getCentreForAdmin } from "@/lib/services/centres";
import { saveCentreAction } from "@/app/admin/centres/actions";

type Params = Promise<{ id: string }>;

export default function EditCentrePage({ params }: { params: Params }) {
  return (
    <div className="w-full max-w-5xl">
      <Link
        href="/admin/centres"
        className="text-subtle hidden items-center gap-1.5 text-sm font-medium md:flex"
      >
        <ArrowLeft size={16} aria-hidden />
        Back
      </Link>
      <h1 className="text-fg mb-6 text-2xl font-bold tracking-tight md:mt-3 md:text-3xl">
        Edit centre
      </h1>
      <Suspense
        fallback={<div className="border-line bg-surface h-96 animate-pulse rounded-2xl border" />}
      >
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  await requireAdmin(`/admin/centres/${id}/edit`);
  const c = await getCentreForAdmin(id);
  if (!c) notFound();
  return (
    <CentreForm
      action={saveCentreAction.bind(null, c.id)}
      initial={{
        name: c.name,
        brand: c.brand,
        address: c.address,
        city: c.city,
        state: c.state,
        pincode: c.pincode ?? "",
        latitude: String(c.latitude),
        longitude: String(c.longitude),
        mapsLink: "",
      }}
      submitLabel="Save changes"
    />
  );
}
