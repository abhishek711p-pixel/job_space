export function buildSearchText(input: {
  title: string;
  companyName: string;
  city: string;
  skills: string[];
}): string {
  return [input.title, input.companyName, input.city, ...input.skills].join(" ").toLowerCase();
}
