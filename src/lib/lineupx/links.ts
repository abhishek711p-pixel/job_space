export const CODING_SITES = [
  "leetcode",
  "codeforces",
  "codechef",
  "hackerrank",
  "hackerearth",
] as const;
export type CodingSite = (typeof CODING_SITES)[number];

export const CODING_SITE_LABELS: Record<CodingSite, string> = {
  leetcode: "LeetCode",
  codeforces: "Codeforces",
  codechef: "CodeChef",
  hackerrank: "HackerRank",
  hackerearth: "HackerEarth",
};

export const CODING_SITE_EXAMPLES: Record<CodingSite, string> = {
  leetcode: "https://leetcode.com/u/username/",
  codeforces: "https://codeforces.com/profile/handle",
  codechef: "https://www.codechef.com/users/handle",
  hackerrank: "https://www.hackerrank.com/profile/username",
  hackerearth: "https://www.hackerearth.com/@username/",
};

const PROFILE_URL: Record<CodingSite, (u: string) => string> = {
  leetcode: (u) => `https://leetcode.com/u/${u}/`,
  codeforces: (u) => `https://codeforces.com/profile/${u}`,
  codechef: (u) => `https://www.codechef.com/users/${u}`,
  hackerrank: (u) => `https://www.hackerrank.com/profile/${u}`,
  hackerearth: (u) => `https://www.hackerearth.com/@${u}/`,
};

const URL_FORMS: Record<CodingSite, RegExp[]> = {
  leetcode: [/^(?:https?:\/\/)?(?:www\.)?leetcode\.com\/(?:u\/)?([^/?#]+)\/?$/i],
  codeforces: [/^(?:https?:\/\/)?(?:www\.)?codeforces\.com\/profile\/([^/?#]+)\/?$/i],
  codechef: [/^(?:https?:\/\/)?(?:www\.)?codechef\.com\/users\/([^/?#]+)\/?$/i],
  hackerrank: [/^(?:https?:\/\/)?(?:www\.)?hackerrank\.com\/(?:profile\/)?([^/?#]+)\/?$/i],
  hackerearth: [/^(?:https?:\/\/)?(?:www\.)?hackerearth\.com\/@([^/?#]+)\/?$/i],
};

const USERNAME = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,39}$/;

export function profileUrl(site: CodingSite, username: string): string {
  return PROFILE_URL[site](username);
}

type LinkCheck = { ok: true; username: string } | { ok: false; error: string };

export function readCodingLink(site: CodingSite, raw: string): LinkCheck {
  const value = raw.trim();
  if (!value) return { ok: true, username: "" };
  let username = value;
  if (/[/:]/.test(value) || /\.com/i.test(value)) {
    const match = URL_FORMS[site].map((re) => re.exec(value)).find(Boolean);
    if (!match?.[1]) {
      return {
        ok: false,
        error: `Enter your ${CODING_SITE_LABELS[site]} profile link (like ${CODING_SITE_EXAMPLES[site]}) or just your username.`,
      };
    }
    username = decodeURIComponent(match[1]);
  }
  if (site === "hackerearth") username = username.replace(/^@/, "");
  if (!USERNAME.test(username)) {
    return {
      ok: false,
      error: `That doesn't look like a ${CODING_SITE_LABELS[site]} username. Use letters, numbers, _, . or -.`,
    };
  }
  return { ok: true, username };
}

export type CodingLinks = Partial<Record<CodingSite, string>>;

export function readStoredLinks(value: unknown): CodingLinks {
  const out: CodingLinks = {};
  if (!value || typeof value !== "object") return out;
  for (const site of CODING_SITES) {
    const v = (value as Record<string, unknown>)[site];
    if (typeof v === "string") out[site] = v;
  }
  return out;
}
