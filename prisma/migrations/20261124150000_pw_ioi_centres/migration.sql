-- The four PW IOI campuses become offline test centres. Addresses are from the
-- campus listings on pwioi.com and Shiksha; pins are the campus (Bengaluru, Noida)
-- or the mall it sits in (Pune: Krome Mall, Lucknow: Platinum Mall).
INSERT INTO "Centre" ("id", "name", "brand", "address", "city", "state", "pincode", "latitude", "longitude", "updatedAt") VALUES
  ('pwioi-bengaluru', 'PW IOI Campus, Bengaluru', 'PW_IOI', '12th Floor, Tower B, Brigade Signature Towers, Old Madras Road, Sannatammanahalli', 'Bengaluru', 'Karnataka', '560049', 13.0541913, 77.7616561, CURRENT_TIMESTAMP),
  ('pwioi-noida', 'PW IOI Campus, Noida', 'PW_IOI', 'First Floor, Silver Springs, Plot 13/14, Sector 126', 'Noida', 'Uttar Pradesh', '201313', 28.540701, 77.332465, CURRENT_TIMESTAMP),
  ('pwioi-pune', 'PW IOI Campus, Pune', 'PW_IOI', '4th Floor, Unit No. 302, Krome Mall, Survey No. 32, Amar Manor, Pune-Solapur Road, Swami Vivekanand Nagar, Hadapsar', 'Pune', 'Maharashtra', '411013', 18.5068644, 73.9076447, CURRENT_TIMESTAMP),
  ('pwioi-lucknow', 'PW IOI Campus, Lucknow', 'PW_IOI', '201, Second Floor, Platinum Mall, T-6, IBB-2, Sushant Golf City, Shaheed Path', 'Lucknow', 'Uttar Pradesh', '226030', 26.7839114, 80.9922292, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- The five placeholder centres (city centre pins, not real addresses) are turned
-- off. Bookings made at them stay as they are.
UPDATE "Centre" SET "active" = false, "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" IN ('noida-62', 'delhi-laxmi-nagar', 'bengaluru-hsr', 'pune-kothrud', 'hyderabad-ameerpet');

-- Every existing job can be taken at the new campuses.
INSERT INTO "JobCentre" ("jobId", "centreId")
SELECT j."id", c."id" FROM "Job" j CROSS JOIN "Centre" c
WHERE c."id" LIKE 'pwioi-%'
ON CONFLICT DO NOTHING;
