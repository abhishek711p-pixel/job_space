# Deploying Job Space on AWS

What the app needs, and what PW DevOps sets up. The code side is ready; the AWS side is theirs.

## Pieces

| Piece               | AWS service                                                                | Notes                                                                                      |
| ------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| App                 | ECS Fargate (or EKS, whatever PW uses) behind an Application Load Balancer | Docker image from `Dockerfile`. Health check: `GET /api/health`                            |
| Database            | RDS Postgres (or keep Neon)                                                | Put RDS Proxy in front when running many app servers                                       |
| Resumes             | Private S3 bucket, block all public access, SSE on                         | Set `S3_BUCKET`. The app's IAM role needs `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `resumes/*` |
| Secrets             | Secrets Manager or SSM                                                     | Every key in `.env.example`                                                                |
| Email               | SES (SMTP)                                                                 | Set `SMTP_*` and `EMAIL_FROM` with SES SMTP credentials and a verified sender domain       |
| SMS (sign in codes) | PW's existing SMS provider                                                 | Not wired yet: `src/lib/sms.ts` throws in production, so sign in won't work until it is    |
| Edge                | CloudFront + AWS WAF                                                       | Rate limit by IP on `/signin` and server actions, bot control                              |
| Logs and alerts     | CloudWatch                                                                 | Alarms on 5xx rate, p95 latency, unhealthy hosts, DB CPU                                   |

## Deploy steps (CI)

1. `npm ci`, `npx prisma generate`, `npm run typecheck`, `npm run lint`, `npm test`
2. `npx prisma migrate deploy` (uses `DIRECT_URL`), before building the new image
3. `docker build --secret id=dotenv,src=.env -t jobspace .` and push to ECR
4. Roll the ECS service to the new image

## Before launch

- [ ] SMS provider wired into `src/lib/sms.ts`
- [ ] SES sender domain verified, out of the SES sandbox, `SMTP_*` and `EMAIL_FROM` set
- [ ] `SESSION_SECRET` set (new, 32+ chars). Never reuse an old or shared key
- [ ] S3 bucket created and `S3_BUCKET` set
- [ ] Strong admin password set (`npm run admin:password`), not the development one
- [ ] `TRUSTED_PROXY_HOPS` matches the proxies in front of the app (1 = load balancer, 2 = CloudFront too)
- [ ] `CRON_SECRET` set and EventBridge calling `POST /api/cron/lineupx-sync` and
      `POST /api/cron/lineupx-results` every 5 minutes
- [ ] LineupX: `LINEUPX_SSO_KEY` (a fresh one: the first was sent by email), `LINEUPX_ONLINE_TEST_ID`,
      `LINEUPX_CENTRE_TEST_ID` for general rounds, and `LINEUPX_APPROVED_TEST_IDS` for approved non-Job-Space-named assessments. Job-linked assessments require an exact category or role domain; `APP_URL` is https so LineupX can send
      learners back to their result page
- [ ] Check the 6 PW IOI campus addresses and map pins at `/admin/centres`, and import any
      other centres from PW ops as a CSV there
- [ ] Privacy Policy and Terms approved by PW legal (they still say "prototype text")
- [ ] Load test on staging: `k6 run -e BASE_URL=<staging> loadtest/browse.js`

## Known limits

- **Shared cache invalidation.** Production app instances keep bounded in-memory cache values and synchronize shared data tags with Postgres every second. Apply the cache-tag migration before building/deploying and test two instances against the same database.
- **Rate limits live in Postgres** (`RateLimit` table). Fine for sign in codes, uploads and bookings. Page traffic limits belong in WAF.
- **Resume reading runs on the web server**, at most `RESUME_PARSE_CONCURRENCY` at once per server. Move it to a queue (SQS + Lambda) if uploads become heavy.
- **Company logos stay in Postgres.** They're small (512 KB max) and few.
