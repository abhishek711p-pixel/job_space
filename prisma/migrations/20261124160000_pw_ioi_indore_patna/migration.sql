-- Two more PW IOI campuses listed on Shiksha (not yet on pwioi.com). Pins are the
-- building: Mangal City Mall (Indore) and Springs Block B, shared with PW Vidyapeeth
-- Ashiana Digha (Patna).
INSERT INTO "Centre" ("id", "name", "brand", "address", "city", "state", "pincode", "latitude", "longitude", "updatedAt") VALUES
  ('pwioi-indore', 'PW IOI Campus, Indore', 'PW_IOI', '6th Floor, Mangal City Mall, Vijay Nagar Square, AB Road, Scheme 54', 'Indore', 'Madhya Pradesh', '452010', 22.752428, 75.896412, CURRENT_TIMESTAMP),
  ('pwioi-patna', 'PW IOI Campus, Patna', 'PW_IOI', '5th Floor, Springs Block B, Ashiana-Digha Road, Balua, Khajpura', 'Patna', 'Bihar', '800014', 25.607934, 85.080935, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "JobCentre" ("jobId", "centreId")
SELECT j."id", c."id" FROM "Job" j CROSS JOIN "Centre" c
WHERE c."id" IN ('pwioi-indore', 'pwioi-patna')
ON CONFLICT DO NOTHING;
