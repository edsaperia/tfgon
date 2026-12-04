# Brief: TFGON intake, the form's receiving function (second build)

You are a builder on **TFGON**, the Tech for Good Organisers Network. Your coordinator is the cloud session https://claude.ai/code/session_018uvzSPGKyoiNguMwg4To3h (session id `session_018uvzSPGKyoiNguMwg4To3h`).

## Read first

1. `CLAUDE.md` in the public repository `edsaperia/tfgon`, especially *One contact form, with joining as a toggle*, *Where applications land* and *Chat alerts for incoming messages*.
2. The site's form code on the branch `claude/site-v1` of `edsaperia/tfgon`: `docs/js/site.js` (how it posts), `docs/js/config.js` (`applicationEndpoint`, `fallbackEmail`) and `tests/form.spec.js`. They show the JSON the form sends: `{name, email, message, join}`, plus `eventLinks` only when `join` is true, and a hidden trap field.
3. From `edsaperia/dev-ops` on `main` (public: `git clone --depth 1 https://github.com/edsaperia/dev-ops` into your scratchpad): `AGENTS.md`, `owner/PROFILE.md`, `CONVENTIONS.md`. Follow CONVENTIONS.md for the draft PR, the `REPORT:` / `QUESTION:` / `FINAL:` comments, *Tests that tell the truth* and *Done means seen working*.
4. TFGON is **off Ed's questions page**. Put nothing on it. Anything that needs Ed goes to your coordinator as a `QUESTION:` on your PR.

## Where you work

- **Code goes in the private repository `edsaperia/tfgon-internal`** (empty, default branch `main`). Attach it with `add_repo` (access `push`). Work on a branch with a draft PR titled **"TFGON intake function — do not merge"**, opened at the start, and subscribe to its activity. The public repository `edsaperia/tfgon` stays site-only.
- Issues created by the function also land in `edsaperia/tfgon-internal`.

## The work: one piece

A **DigitalOcean Function** (Node.js) that receives the site form's JSON and opens one GitHub **issue** in `edsaperia/tfgon-internal` per submission.

**Behaviour**
- Accept `POST` with `application/json` only. Answer CORS for these origins only: `https://edsaperia.github.io` and `https://techforgoodorganisers.uk` (and `https://www.techforgoodorganisers.uk`). Answer the `OPTIONS` preflight.
- Validate:
  - `name` 1–200 characters and `email` a plausible address, both required;
  - `message` up to 5,000 characters, required unless `join` is true;
  - `eventLinks` required and non-empty when `join` is true, up to 2,000 characters.
  - Reject anything else with a 4xx and a short JSON error.
- **Trap field filled:** answer 200 as if it worked, and open no issue.
- **Issue title:** `Application: {name}` when `join` is true, otherwise `Message: {name}`.
- **Labels:** `application` or `contact`. Create them if they're missing.
- **Issue body:** the full submission, readable in Markdown: name, email, the message, and the event links (when joining), plus the time received (UTC).
  - Ed chose (question 66 c) that the TFGON WhatsApp group sees the full preview, so no field is hidden.
  - Put the message (or, for applications, the event links) **first** in the body, so the chat tool's 200-character preview shows the substance.
  - Treat every field as untrusted text. Escape it so it can't add mentions (`@`), close fences or inject Markdown links that pretend to be something else.
- Answer `{ok: true}` once GitHub confirms the issue. If GitHub fails, answer a 5xx so the site shows its fallback address.
- Light abuse protection: a body-size cap of about 20 KB, and reject obviously automated floods if that's simple within the platform. Say what you did.

**The GitHub key**
- The function reads a GitHub token from its environment (for example `GITHUB_TOKEN`) and the target repository from a non-secret setting.
- The token must be a **fine-grained personal access token limited to `edsaperia/tfgon-internal`, with Issues: read and write** and nothing else.
- **You never see, store or commit the token.** Ask Ed (through a `QUESTION:` to the coordinator) to create it and paste it into the function's environment himself, in DigitalOcean's control panel. Give him exact, short steps. Until then, test against a mock.

**Deploying**
- Ed's DigitalOcean account is reachable from this environment (`api.digitalocean.com`; the proxy supplies the credential, so give `doctl` a dummy token if it insists).
- **Create one new Functions namespace for TFGON (for example `tfgon`, region `lon1`) and touch nothing else in the account:** other projects, including Topic, run there.
- Deploy the function and report its public URL. If anything would cost money beyond the Functions free allowance, stop and ask first.
- Do **not** change the site. The coordinator will brief the site builder to set `applicationEndpoint` once your URL works.

## Tests

Seen failing first, run locally with no network: valid contact message → issue request with the right title, label and body; valid application → `Application:` title and links first; missing fields → 4xx; trap field → 200 and no GitHub call; wrong origin → no CORS allowance; GitHub error → 5xx; Markdown/mention escaping. Put the command in the FINAL.

**Done means seen working:** once Ed has added the token, submit one real test through the deployed URL (a clearly marked test: `name: "TEST — please ignore"`). Show the issue it opened, then close that issue with a comment saying it was a test.

## Finishing

Post `FINAL:` on your PR, as CONVENTIONS.md describes. Include:
- the function URL;
- the namespace and region;
- the test command and its results;
- the test issue's link;
- exactly what Ed did or still has to do (token; the webhook from `tfgon-internal` to the Chat Hackers GitHub Issues tool; `!github link edsaperia/tfgon-internal` in the TFGON group);
- your calls, numbered;
- a *Rough or unverified* section.

Then wake your coordinator: `create_trigger` with `persistent_session_id: "session_018uvzSPGKyoiNguMwg4To3h"` and the prompt *"TFGON intake PR: FINAL posted, please review — <link>"*, then `fire_trigger`, then `delete_trigger`. Do the same with a blocking `QUESTION:`. Never merge your PR. Never put a secret in a file, a commit, an environment variable you set yourself, or a comment.
