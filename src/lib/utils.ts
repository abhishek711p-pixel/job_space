export function searchParamsToObject(params: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  params.forEach((value, key) => {
    if (value.trim() !== "") result[key] = value;
  });
  return result;
}
