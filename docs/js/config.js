// The site's settings, in one place.
window.TFGON_CONFIG = {
  // Where the form sends messages and applications: the intake function on
  // DigitalOcean (live since 2026-12-04). Public by nature, since the browser
  // sends to it; it holds no secret. If it is emptied, the form sends nothing
  // and shows the fallback address below.
  applicationEndpoint: 'https://faas-lon1-917a94a7.doserverless.co/api/v1/web/fn-6f28b431-0d0b-4c02-bf43-4944d302ae1e/intake/submit',

  // Shown when the form cannot send (Ed's choice, public; 2026-11-29).
  fallbackEmail: 'ed@newspeak.house'
};
