"use client";

import { usePathname } from "next/navigation";
import ShareOptions from "@/components/ui/ShareOptions";

type Props = { title: string; companyName: string };

export default function ShareJob({ title, companyName }: Props) {
  const pathname = usePathname();
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-2 sm:[&>button]:px-4">
      <ShareOptions
        href={pathname}
        title={title}
        text={`${title} at ${companyName} on Job Space`}
        look="grid"
      />
    </div>
  );
}
