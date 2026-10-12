# ScamSavvy approved implementation

Approved October 11, 2026. Implement locally; no deployment or paid API testing without a concrete reason. Preserve unrelated user files and existing historical records.

## Tasks

- [x] Shared brand shell: real logo, Manrope headings/tool copy, Atkinson Hyperlegible Next homepage body, light navy/teal/cream palette. Real Next routes /, /check, /practice, /resources, /about, /privacy. Ordinary scrolling, visible focus, 44px controls, mobile/desktop layouts.
- [x] Homepage, Resources and About: match approved mockups. Resources starts with no selection; choices are replaced by guidance with a return button. Four recovery accordions, source links, unchanged booklet. About first person, no photo, broader location, small virtual note. Publish contact link only when configured active.
- [x] Checker: preserve OCR/text review, compact next-action-first results, uncertainty, no percentages, original message expandable. No content persistence or guest identity cookies.
- [x] Practice: server-owned scenario library, hidden fixed outcomes, independent even legitimacy mix and 40/45/15 difficulty weights. Short introduction, typed conversation, prepared hints, optional early stopping signal, five-reply reminder. Compact review with outcome and collapsed original transcript. No extra end form.
- [x] Safeguards: strict bounded inputs/outputs, no arbitrary client personas. Existing libSQL shared storage for aggregate counts and atomic reservations only. Conservative request-based paid allowance; production refuses AI work without shared remote storage. Paid calls require explicit configured allowance. Start on Groq only as the user chose; retain an optional explicitly budgeted Claude configuration. Disable obsolete content-sharing endpoints without deleting historical records.
- [x] Verify: meaningful scenario selection/validation/budget tests, TypeScript, production build, scoped lint, mobile/desktop browser flows with intercepted API responses and zero live AI calls. Review errors, OCR limits, back navigation, malformed responses, keyboard and privacy.

## Interfaces and limits

Scenario selection returns public id/title/description/channel/startMessage/hint only. Conversation and review accept scenarioId and validated alternating messages, never arbitrary persona/outcome. Review returns takeaway/observation/nextStep and server-owned outcome/explanation. No contents in URLs.

Message maximum 5000 characters; participant reply maximum 1000; maximum 12 participant replies per practice; request body maximum 60000 bytes. AI responses no-store. Paid allowance is reserved conservatively before calls and never inferred from displayed tokens. No provider fallback that spends money silently.

## Review focus

Shared workshop network must not exhaust an individual per-minute bucket. Multiple replicas must share budget accounting. Wrong/malformed model output cannot produce false assurance. Finishing a practice must not claim actions occurred outside the conversation. Retrying failures must not append duplicate participant replies. Contact provisioning/domain cutover remain launch tasks.

