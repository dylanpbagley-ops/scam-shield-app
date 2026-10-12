# ScamSavvy local implementation and launch

## Local review

Run `npm run dev`, then open http://localhost:3000. Each page has its own URL: `/`, `/check`, `/practice`, `/resources`, `/about`, `/privacy`.

Run `npm test` for scenario distribution, input validation, independent workshop session quotas and atomic reservations. `node scripts/browser-check.mjs` uses the installed Playwright runtime and intercepts AI responses; it makes no paid calls. It exercises all pages at 320/390/1440px, results/error/retry states, hints, five-reply and early review prompts, transcript expansion, resource selection, downloads and route navigation. Screenshots are in ignored `artifacts/preview/`.

## API configuration

The local provider was changed from Claude to Groq as agreed. The message analyzer uses Groq's gpt-oss-120b; practice uses gpt-oss-20b. No silent paid fallback is configured. Provider rate limits can still be reached; the client keeps the conversation and offers a retry or Resources.

`AI_PROVIDER=groq` and `AI_MONTHLY_BUDGET_CENTS=0` are the starting settings. Switching to Claude requires an explicit budget. Each paid request reserves 10 cents before it starts; this is deliberately conservative, not a measurement of the bill. Actual token usage, provider invoices and plan limits are distinct from these reservations. Automatic SDK retries are disabled to prevent hidden repeated charges. Before enabling a paid provider, check current model prices against the input/output limits and adjust the reservation if necessary. The application allowance is not a provider billing cap.

`AI_MONTHLY_REQUEST_LIMIT` defaults to 10000 requests across all tools. It is an application ceiling, not a promise about the free Groq plan. Individual browser sessions can reserve 80 requests per ten-minute window; a network can reserve 3000. Monthly reservations, rate buckets and daily success/error counts are the only new database records. No message contents or transcript are logged or stored. Expired rate buckets are removed by the next reservation. Sessions use a signed browser-session cookie.

## Before deployment

1. Configure a shared remote libSQL database with `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. The existing driver is reused. On Vercel, tools fail closed if configured with a local file database; local SQLite cannot coordinate across Vercel instances. No database was provisioned and no cloud configuration changed during local implementation.
2. Set a stable random `TOOL_SESSION_SECRET`. Configure `ADMIN_SECRET` only if private operational totals are needed. POST `/api/admin/stats` with `{ "password": "your secret" }` returns daily counts and monthly request/reservation totals. Never put this secret in client code.
3. Keep the Groq provider and zero paid allowance until actual demand justifies a change. Do a minimal live provider smoke test and review example output before launch; browser verification used controlled responses to avoid API costs. The AI's consistency and educational impact have not been established by these UI tests.
4. Set `WORKSHOP_CONTACT_EMAIL=contact@stayscamsavvy.org` only when that inbox is working. The site shows a neutral availability note until then.
5. Connect stayscamsavvy.org and verify HTTPS, canonical host navigation, privacy/provider policies, booklet download and email delivery. Review hosting and provider retention settings; the app does not promise no third-party retention.

The current participant booklet is included unchanged. Legacy account, history, contacts and second-opinion endpoints return 410 and cannot store or share new content. Historical database records are preserved, not deleted; any later cleanup or old-user export needs a separately authorized migration. Unused legacy source files remain for recovery, but the live page tree does not import the old animation shell.

Vercel CLI 63.1.2 is installed. This Windows agent session uses the ignored `.vercel/cli-config` folder for stable authentication; pass `--global-config .vercel/cli-config` to deployment and environment commands. Never commit this folder or print its credentials.


## Preview verification - October 11, 2026

A protected preview was built using the existing Vercel project and remote database credentials. All six pages and the unchanged booklet returned HTTP 200. Small fictional Groq requests exercised message checking, conversation and review successfully; no Claude calls were made. The production deployment and domain remain unchanged. Preview overrides set AI_PROVIDER=groq, AI_MONTHLY_BUDGET_CENTS=0 and a generated session-signing secret. Apply these settings deliberately when preparing production; existing project-level settings still retain the old provider choice.

A live output exposed an unsupported greeting warning and third-person review copy. Warning signs now require verbatim evidence that exists in the submitted text, with a regression test; review instructions address the participant directly. Evidence matching does not prove the AI interpretation is correct. Eleven automated tests pass. Review the final preview on a phone before promoting.

The next live review check generated unsafe transfer advice. The final review now uses prepared takeaway/next-step guidance and server-owned outcomes. AI selects only a short excerpt from the participant replies; the server verifies that excerpt is present before showing it. Model-generated advice and outcome fields are ignored. A regression test covers hostile advice and fabricated evidence.

Final protected preview: https://scam-shield-7r2qkmmak-dylanpbagley-6183s-projects.vercel.app (deployment dpl_CjpoLqQceopK8yuDxkprVNNsamek). Final deployed review returned the verified participant excerpt and prepared next-step guidance. All pages and booklet returned HTTP 200. The public production alias was checked and still points to dpl_HiWfcF1MRBUuXdKeJxXGfnKKYWnt. Production promotion and domain/email setup remain pending phone review.

## Published - October 11, 2026

The user approved replacing production after reviewing the preview on their phone. Vercel created production deployment dpl_9hoyXQciEdsXsoqtR3vqSZWRd1Kn from the approved preview source. The current public URL is https://scam-shield-app-red.vercel.app/. All six pages and the booklet returned HTTP 200 without authentication. One fictional production practice request returned HTTP 200; malformed checker input returned HTTP 400 without an AI call. Production AI_PROVIDER is Groq; paid allowance is zero, monthly request ceiling 10000, and TOOL_SESSION_SECRET is configured. No Claude requests were made. The prior production deployment remains available for rollback.

Custom domain connection and the workshop inbox remain pending. Production is deployed from the approved local source; Git changes have not been committed or pushed. Do not redeploy an older main-branch version over it inadvertently.

## Custom domain connected - October 11, 2026

stayscamsavvy.org and www.stayscamsavvy.org are attached to the ScamSavvy Vercel project. The user configured the two recommended apex A records at GoDaddy; the existing www CNAME to the apex is valid. GoDaddy nameservers and unrelated records remain unchanged. Vercel verified both domains; all six routes returned HTTP 200 over public HTTPS on both hosts. No AI calls were needed for domain verification. Workshop email provisioning remains pending.

## Workshop inbox live - October 11, 2026

The user confirmed Gmail SPF, DKIM and DMARC all PASS and that a new message reached the main inbox. A reply to contact@stayscamsavvy.org arrived in Zoho, confirming incoming delivery and the public alias. Public DNS now shows Zoho MX records, a managed SPF record and the zoho DKIM selector. WORKSHOP_CONTACT_EMAIL is configured in production. Approved source was rebuilt as dpl_Ac2kseoidziSo6JDsidWLKRHcmMs; https://stayscamsavvy.org/about returned HTTP 200 with mailto:contact@stayscamsavvy.org and no placeholder. No live AI requests were needed. Authentication improves delivery but does not guarantee inbox placement.
