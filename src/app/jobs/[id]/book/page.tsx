import BookPage from "@/components/qualify/BookPage";

export { metadata } from "@/components/qualify/BookPage";

export default function JobBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BookPage searchParams={searchParams} jobRef={params.then(({ id }) => id)} />;
}
