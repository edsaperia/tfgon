# Offboarding a TFGON member

A checklist for when an organiser leaves the Tech for Good Organisers Network, or a community stops. Joining is covered in [ONBOARDING.md](ONBOARDING.md).

This repository is public: never put phone numbers, personal emails or invite links in it.

## Checklist

- [ ] **TFGON WhatsApp group:** remove them.
- [ ] **[`edsaperia/tfgon-internal`](https://github.com/edsaperia/tfgon-internal):** remove their access (Settings → Collaborators).
- [ ] **Calendar:** take them off the quarterly meeting and retreat invitations.
- [ ] **Onboarding calls:** in `data/members.json` in `tfgon-internal`, set their `onboarding` to false or remove their entry. Never reuse their `id`, because old `nominee:` labels refer to it. Re-assign any open application nominated to them.
- [ ] **Website directory:** in [`docs/data/communities.json`](docs/data/communities.json), update their community's organisers. If the community itself has stopped, set its `status` to `"past"`: it moves to *Inactive Communities* and off the map.
- [ ] **Anything they held:** shared logins, event pages or accounts they ran for the network.
