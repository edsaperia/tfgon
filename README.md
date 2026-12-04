# tfgon

The public website of the **Tech for Good Organisers Network (TFGON)**: organisers of UK tech-for-good communities who share knowledge, strengthen existing networks and support new ones.

- **The site** is static and lives in [`docs/`](docs/). GitHub Pages serves it from `main` at <https://www.techforgoodorganisers.uk/>.
- **Events and the directory** are plain data files: [`docs/data/events.json`](https://github.com/edsaperia/tfgon/blob/main/docs/data/events.json) and [`docs/data/communities.json`](https://github.com/edsaperia/tfgon/blob/main/docs/data/communities.json). Each starts with an `_about` note explaining its fields.
- **Design:** the logo, palette, typefaces and place icons (with their style guide) are worked out in [`design/` on the `design-v1` branch](https://github.com/edsaperia/tfgon/tree/design-v1/design) ([PR #3](https://github.com/edsaperia/tfgon/pull/3)).

## The private side: `edsaperia/tfgon-internal`

The site's **Get in touch / Apply to join** form sends each submission to a small function. The function opens an issue in the private repository [`edsaperia/tfgon-internal`](https://github.com/edsaperia/tfgon-internal), and the TFGON WhatsApp group is told. That repository holds:
- **the submissions:** issues labelled `application` or `contact`;
- **the function's code** and its deploy;
- **the member onboarding and offboarding checklists**, the onboarding nomination rules (`NOMINATIONS.md`) and the private members file. Its README links back here.

Only members have access to it. Nothing private ever belongs in this repository: no phone numbers, personal emails, invite links or meeting links.
