import { prismaRead } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await prismaRead.company.findUnique({
    where: { id },
    select: { logoData: true, logoMime: true },
  });

  if (!company?.logoData || !company.logoMime) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(company.logoData), {
    headers: {
      "Content-Type": company.logoMime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
