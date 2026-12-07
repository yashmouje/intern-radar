# Intern Radar

One feed for internships, co-ops and new-grad roles across **tech, accounting, finance and consulting**, with Canada first.

**Live:** [jobs.yashmouje.com](https://jobs.yashmouje.com)

Most job trackers only cover software roles. Intern Radar also pulls early-career postings straight from the careers sites of Canadian banks, insurers, Big 4 / advisory firms and fintechs, so business students get the same single feed engineers do.

## What it does

- **Tech roles** come from the [SimplifyJobs](https://github.com/SimplifyJobs) community internship and new-grad lists.
- **Business roles** are polled directly from ~34 employer job boards (Workday, Greenhouse and Ashby): TD, RBC, BMO, CIBC, Manulife, Sun Life, Brookfield, PwC, RSM, Morgan Stanley, BlackRock, Bank of America, Wealthsimple, Stripe, Ramp and more.
- **Classifies** every posting as internship / co-op or new grad, and accounting, finance or consulting. Senior, front-line and experienced roles are filtered out.
- **Tags region** (Canada / US / remote). Canada is the default view.
- **Saved and applied** marks stay in your browser (`localStorage`). No account needed.

## How it works

```
public/index.html   React (from CDN) single-page UI: filters, search, saved/applied
api/jobs.js         Vercel serverless function that fetches and normalizes everything
```

`GET /api/jobs?part=tech` returns the Simplify feeds (fast).
`GET /api/jobs?part=biz` returns the employer boards (slower, about 30 sources polled through a small concurrency pool with retries and backoff to stay under rate limits).

The page loads tech roles right away and fills in business roles as they arrive. Both responses are cached at Vercel's CDN with a long `stale-while-revalidate` window, so visitors always get the last good copy instantly while a refresh runs in the background (about every 15 minutes).

## Run it locally

```bash
npm i -g vercel
vercel dev
```

No API keys or environment variables needed.

## Adding an employer

Add a row to `WORKDAY`, `GREENHOUSE` or `ASHBY` in `api/jobs.js`. A Workday entry is `[display name, host, tenant, site, home region]`, all taken from the company's careers URL (`https://<host>.myworkdayjobs.com/<site>`).

---

Built by [Yash Mouje](https://yashmouje.com) · first shipped October 2026
