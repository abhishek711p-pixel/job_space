# Deploying Job Space on AWS

What the app needs, and what PW DevOps sets up. The code side is ready; the AWS side is theirs.

## Pieces

| Piece               | AWS service                                                                | Notes                                                                                      |
| ------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| App                 | ECS Fargate (or EKS, whatever PW uses) behind an Application Load Balancer | Docker image from `Dockerfile`. Health check: `GET /api/health`                            |
| Database            | RDS Postgres (or keep Neon)                                                | Put RDS Proxy in front when running many app servers                                       |
| Resumes             | Private S3 bucket, block all public access, SSE on                         | Set `S3_BUCKET`. The app's IAM role needs `s3:PutObject`, `s3:DeleteObject` on `resumes/*` |
| Secrets             | Secrets Manager or SSM                                                     | Every key in `.env.example`                                                                |
| Email               | SES (SMTP)                                                                 | Set `SMTP_*` and `EMAIL_FROM` with SES SMTP credentials and a verified sender domain       |
| SMS (sign in codes) | PW's existing SMS provider                                                 | Not wired yet: `src/lib/sms.ts` throws in production, so sign in won't work until it is    |
| Edge                | CloudFront + AWS WAF                                                       | Rate limit by IP on `/signin` and server actions, bot control                              |
| Logs and alerts     | CloudWatch                                                                 | Alarms on 5xx rate, p95 latency, unhealthy hosts, DB CPU                                   |

## Deploy steps (CI)

1. `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`
2. `docker build --secret id=dotenv,src=.env -t jobspace .` and push to ECR
3. `npx prisma migrate deploy` (uses `DIRECT_URL`), before the new image goes live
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
      `LINEUPX_CENTRE_TEST_ID` and `LINEUPX_MOCK_URL` set; `APP_URL` is https so LineupX can send
      learners back to their result page
- [ ] Import the real centre list at `/admin/centres` (CSV from PW ops), then turn off the
      5 placeholder centres and pick real ones on each job
- [ ] Privacy Policy and Terms approved by PW legal (they still say "prototype text")
- [ ] Load test on staging: `k6 run -e BASE_URL=<staging> loadtest/browse.js`

## Known limits

- **Cache is per server.** Job pages use Next.js `"use cache"`, held in each server's memory. With more than one server, an admin edit refreshes only the server that handled it until the cache expires (hours). Run one task to start, or add a shared cache handler (Redis / ElastiCache) before scaling out.
- **Rate limits live in Postgres** (`RateLimit` table). Fine for sign in codes, uploads and bookings. Page traffic limits belong in WAF.
- **Resume reading runs on the web server**, at most `RESUME_PARSE_CONCURRENCY` at once per server. Move it to a queue (SQS + Lambda) if uploads become heavy.
- **Company logos stay in Postgres.** They're small (512 KB max) and few.
