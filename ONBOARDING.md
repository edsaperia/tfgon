# Onboarding a new TFGON member

A checklist for welcoming a new member organiser to the Tech for Good Organisers Network. Leaving is covered in [OFFBOARDING.md](OFFBOARDING.md).

This repository is public: never put phone numbers, personal emails or invite links in it. Send those to the person directly.

## How an application arrives

Someone applies through the **Get in touch / Apply to join** form on the website. The application becomes an issue labelled `application` in the private repository [`edsaperia/tfgon-internal`](https://github.com/edsaperia/tfgon-internal), and the TFGON WhatsApp group is told.

The issue's first line names the organiser nominated for the onboarding call: the nearest one if a postcode was given, otherwise the next in the rotation. How nominations work is in `NOMINATIONS.md` in that repository.

## Checklist

- [ ] **Onboarding call:** the nominated organiser emails the applicant (the address is in the issue) and has a call. If they can't, they swap the issue's `nominee:` label to someone else and say so in a comment.
- [ ] **After the call:** label the application `call-done`, so no reminder is posted a week after it arrived.
- [ ] **Decide** at (or before) the next meeting, and note the decision on the issue.
- [ ] **TFGON WhatsApp group:** add them.
- [ ] **`edsaperia/tfgon-internal`:** invite their GitHub account (Settings → Collaborators), so they can open the issues the WhatsApp group links to. *Triage* is enough to read, comment and label; *Write* also lets them close.
- [ ] **Calendar:** add them to the quarterly online meetings and the next retreat invitation.
- [ ] **Onboarding calls for others:** ask whether they'd like to take onboarding calls for future applicants. Add them to `data/members.json` in `tfgon-internal`, with `onboarding` true or false and their postcode district (never a full address).
- [ ] **Website directory:** add their community to [`docs/data/communities.json`](docs/data/communities.json) in this repository: name, region, website and organisers' names. Add an email address or photo only with that person's consent.
- [ ] **Close the application issue** with a note of what was done.
