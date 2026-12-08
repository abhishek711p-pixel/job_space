-- The line under the name on a passport now names the category of the job the round was
-- booked for (Tech, Sales and ops, ...) instead of that job's title. Existing passports are
-- brought in line; Passport IDs (HNT-..) are not changed.
UPDATE "Passport" p
SET "track" = LEFT(c."name", 60)
FROM "QualificationBooking" b
JOIN "Job" j ON j."id" = b."jobId"
JOIN "Category" c ON c."id" = j."categoryId"
WHERE b."id" = p."bookingId";
