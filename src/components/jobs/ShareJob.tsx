"use client";

import { usePathname } from "next/navigation";
import ShareOptions from "@/components/ui/ShareOptions";

type Props = { title: string; companyName: string };

export default function ShareJob({ title, companyName }: Props) {
  const pathname = usePathname();
  return <ShareOptions href={pathname} text={`${title} at ${companyName} on Job Space`} />;
}
