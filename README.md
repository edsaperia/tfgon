# tfgon

The public website of the **Tech for Good Organisers Network (TFGON)**: organisers of UK tech-for-good communities who share knowledge, strengthen existing networks and support new ones.

- **The site** is static and lives in `docs/` (on the `claude/site-v1` branch until launch). GitHub Pages serves it, with a preview at <https://edsaperia.github.io/tfgon/>. It will move to techforgoodorganisers.uk at launch.
- **Events and the directory** are plain data files: [`docs/data/events.json`](https://github.com/edsaperia/tfgon/blob/claude/site-v1/docs/data/events.json) and [`docs/data/communities.json`](https://github.com/edsaperia/tfgon/blob/claude/site-v1/docs/data/communities.json) (on the `claude/site-v1` branch until launch). Each starts with an `_about` note explaining its fields.
- **Design:** the logo, palette, typefaces and place icons (with their style guide) are worked out in `design/` on the `design-v1` branch.

## The private side: `edsaperia/tfgon-internal`

The site's **Get in touch / Apply to join** form sends each submission to a small function. The function opens an issue in the private repository [`edsaperia/tfgon-internal`](https://github.com/edsaperia/tfgon-internal), and the TFGON WhatsApp group is told. That repository holds:
- **the submissions:** issues labelled `application` or `contact`;
- **the function's code** and its deploy;
- **the member onboarding and offboarding checklists**, the onboarding nomination rules (`NOMINATIONS.md`) and the private members file.

Only members have access to it. Nothing private ever belongs in this repository: no phone numbers, personal emails, invite links or meeting links.
