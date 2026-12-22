// Load test for the public pages: home, job list, search, job details.
//
// Run against STAGING only, never production without PW DevOps saying yes:
//   k6 run -e BASE_URL=https://staging.example.com loadtest/browse.js
//
// Sign in is left out on purpose: every code sends a real SMS and costs money.
// Test it separately with SMS turned off on staging.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:3000";

export const options = {
  stages: [
    { duration: "2m", target: 200 }, // warm up
    { duration: "5m", target: 1000 }, // normal busy day
    { duration: "3m", target: 3000 }, // result day spike
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // under 1% errors
    http_req_duration: ["p(95)<800"], // 95% of pages under 0.8 s
  },
};

const SEARCHES = ["react", "data analyst", "sales", "intern", "python", "remote"];

export default function () {
  const home = http.get(`${BASE}/`);
  check(home, { "home 200": (r) => r.status === 200 });
  sleep(1);

  const q = SEARCHES[Math.floor(Math.random() * SEARCHES.length)];
  const list = http.get(`${BASE}/jobs?q=${encodeURIComponent(q)}`);
  check(list, { "jobs 200": (r) => r.status === 200 });

  const ids = [...list.body.matchAll(/href="\/jobs\/([a-z0-9][a-z0-9-]*)"/g)].map((m) => m[1]);
  if (ids.length > 0) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    const job = http.get(`${BASE}/jobs/${id}`);
    check(job, { "job 200": (r) => r.status === 200 });
  }
  sleep(2);

  const health = http.get(`${BASE}/api/health`);
  check(health, { "health 200": (r) => r.status === 200 });
  sleep(1);
}
