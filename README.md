# Deucon website

The website for **Deucon (Pty) Ltd**, electrical engineering consultants based in Durban, working across KwaZulu-Natal.

Plain HTML, CSS and a little JavaScript. There is no build step, no database and nothing to install.

## Files

| Path | What it is |
|---|---|
| `index.html` | The homepage |
| `insights/` | Blog index, articles and the shared `insights.css`. Hidden for now: unlinked from the site and marked noindex (see the comment above the Insights section in `index.html` to bring it back) |
| `projects/template/` | Project one-pager template (not linked, hidden from search engines) |
| `privacy/` | Privacy notice (POPIA), including cookies and the visit counter |
| `terms/` | Terms of use (draft for Gavin to review; company name, registration number and address still to add) |
| `assets/visits.js` | Lead tracker link and the silent visit counter, loaded on every page |
| `brand/logo/` | Logo files (SVG and PNG), favicon and social profile picture |
| `images/` | Sector and article photos |

## Editing contact details

Email, cell number, social links and the "years of experience" figure live in one place: the `DEUCON` settings block near the bottom of `index.html`. Change them there and every button and link on the page updates.

The lead tracker web app link lives in `assets/visits.js` (`DEUCON_ENDPOINT`), used by both the enquiry form and the visit counter.

## Visit counter

Every page counts one visit per browser session in the "Visits" tab of the Deucon Leads Google Sheet. Nothing shows on the site while `DEUCON_SHOW_VISITS` in `assets/visits.js` is `false`. Gavin's plan: switch it to `true` once the count passes about 100, and the total appears in the homepage footer.

## Strict rules

These rules are also written at the top of `index.html`.

1. **No em dashes, ever.** Do not use the long em dash character anywhere, in page text or code. Rewrite with a comma, full stop, colon or brackets instead. The short en dash in time ranges is allowed.
2. **Check before publishing.** Search the files for the em dash character before every upload. There must be zero matches.
3. **Contact details live in one place.** Only edit them in the `DEUCON` settings block.

## To do

- [ ] **Company profile download.** A one-page PDF capability statement for tenders (services, experience, contact). Build a download link into the site once the profile is ready.
- [x] **Services flow diagram.** Done: the Services section is now an interactive diagram from the grid to the building. Its wording (title, summary, examples, form option) lives in the `ZONES` object in the last script of `index.html`. Later: link zones to project write-ups once they exist.
- [ ] **Final logo.** Swap the final files into `brand/logo/` (same filenames) once Gavin picks from the 3 to 4 concepts, including the simplified "D" mark. The leadership tile shows the logo, not a photo, at Gavin's request.
- [ ] **Gavin's CV.** Refine the services list, his background and the "Service needed" options in the form.
- [ ] **First project write-up.** Copy `projects/template/`, fill it in with the client's permission, and add its card to the Projects section.
- [ ] **Real project photos.** Replace stock sector photos as work is completed (drone photos are an option).
- [ ] **Show the visit counter** once it passes about 100 visits (see above).
- [ ] **Go live on deucon.co.za.** Needs technical admin access from Bowman/Leon for the domain's DNS.
- [ ] **Social links.** Deucon Facebook and YouTube pages, and a Deucon LinkedIn company page beside Gavin's profile.

## Previewing locally

Open `index.html` in a browser, or serve the folder with any static server, for example:

```bash
npx http-server@14.1.1 . -p 8642
```

## Publishing

The site can be hosted anywhere that serves static files, for example GitHub Pages or the existing xneelo hosting for deucon.co.za. Email for deucon.co.za is handled separately, so changing where the website is hosted does not affect email.
