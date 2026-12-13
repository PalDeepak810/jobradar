# Career-page job watcher: phase-by-phase build plan

Dec 13, 2026 · @Deepak

## Goal and approach

The plan builds a watcher that checks company career pages for new job openings and notifies the candidate, in 8 phases over about 5 to 6 weeks. Each phase ends with something working, so a usable system exists at every step.

The core idea is to use the public JSON endpoints of applicant tracking systems (ATS) such as Greenhouse and Lever instead of scraping HTML. A few adapters then cover hundreds of companies. The stack is Java Spring Boot, Postgres, RabbitMQ and Docker, and it all runs on Windows.

## What we are building

A personal job-alert service that watches the career pages of chosen companies and sends the candidate a message when a new matching job appears. It reads each company's own careers data instead of job boards like LinkedIn, so alerts arrive earlier and nothing depends on a third-party board.

There are three inputs and one output:

- **Candidate profile:** the roles, skills, locations and experience level the candidate wants, plus terms to exclude.
- **Company list:** each company's careers page URL.
- **Schedule:** how often each company is checked.
- **Output:** a Telegram message for each new job that matches the profile, sent once.

## How it works end to end

A job travels from a company's careers page to the candidate's phone in eight steps.

1. The candidate creates a profile (roles, skills, locations, experience, excluded keywords) and links their Telegram account.
2. A company is added by pasting its careers URL. The system detects which applicant tracking system (ATS) it uses, such as Greenhouse or Lever, and saves the company with that adapter type.
3. The scheduler finds companies that are due for a crawl and publishes one crawl task per company to RabbitMQ.
4. A crawl worker takes the task, picks the adapter for that ATS, fetches the company's jobs as JSON and converts them to one common format.
5. The worker compares the fetched jobs with the database by job ID: an unseen ID is a new job, a missing ID is a closed job, and a changed hash is an updated job.
6. For every new job, the worker publishes a `job.new` event.
7. The matcher scores the job against each active profile and creates a notification record when the score passes the threshold.
8. The notifier sends the Telegram message and marks the record as sent. A unique key on candidate and job prevents duplicates, even after retries.

## Services and their responsibilities

Start as one Spring Boot application with these as separate packages that talk through RabbitMQ queues. Split them into separate deployables only when there is a reason to.

| Service | Responsibility | Talks to |
| --- | --- | --- |
| Profile and company API | REST endpoints to create profiles, add companies and link Telegram | Postgres |
| ATS detector | Maps a careers URL to an ATS type and slug, and test-fetches once before saving | Company sites |
| Scheduler | Selects companies due for a crawl and enqueues crawl tasks | Postgres, RabbitMQ |
| Crawl worker | Runs the adapter, normalizes jobs, diffs against the database, stores results, publishes `job.new` | RabbitMQ, Postgres, company sites |
| Matcher | Scores each new job against each active profile and creates notification records | RabbitMQ, Postgres |
| Notifier | Sends Telegram messages, retries failures, marks records as sent | RabbitMQ, Postgres, Telegram API |

## Data models

Six tables hold everything the system needs.

| Table | Key fields | Purpose |
| --- | --- | --- |
| `candidate_profile` | id, name, telegram\_chat\_id, keywords, locations, min and max experience, excluded\_terms, active | What the candidate wants |
| `company` | id, name, careers\_url, ats\_type, ats\_slug, crawl\_interval, last\_crawled\_at, status | Which pages to watch and how |
| `job` | id, company\_id, external\_id, title, location, url, status, first\_seen\_at, last\_seen\_at, content\_hash | Normalized jobs; unique on company\_id + external\_id |
| `crawl_run` | id, company\_id, started\_at, finished\_at, status, jobs\_found, new\_count, error | History and failure tracking per crawl |
| `match` | candidate\_id, job\_id, score | Why a job was or was not sent |
| `notification` | candidate\_id, job\_id, channel, status, sent\_at | Delivery record; unique on candidate\_id + job\_id |

## How the candidate provides details

Start with a plain REST endpoint and add a UI later. The candidate sends a profile as JSON:

```json
{
  "name": "Asha",
  "keywords": ["java", "spring boot", "backend"],
  "locations": ["Bengaluru", "Remote"],
  "minExperience": 0,
  "maxExperience": 2,
  "excludedTerms": ["senior", "staff", "manager"]
}
```

Telegram is linked in three steps: the system returns a one-time link token, the candidate sends `/start <token>` to the bot, and the bot saves their chat ID on the profile. From then on, the notifier can message them.

The matcher uses this profile as follows: a job needs at least one keyword in its title or description, a location that fits, and none of the excluded terms in the title. Each satisfied rule adds to a score, and a job is sent when the score reaches a threshold stored in the profile.

## How career pages are incorporated

Most companies publish jobs through a small number of ATS products, and each exposes public JSON for its job board. One adapter per ATS therefore covers many companies.

| ATS | URL pattern that identifies it | Data source to call |
| --- | --- | --- |
| Greenhouse | `boards.greenhouse.io/<slug>` or `job-boards.greenhouse.io/<slug>` | Public job-board API using the slug (verify the exact endpoint in a browser first) |
| Lever | `jobs.lever.co/<slug>` | Public postings API using the slug, with JSON output |
| Others (Ashby, SmartRecruiters, Workday) | Their own domains | Added later, one adapter each |

Adding a company works like this:

1. Paste the careers URL into the company endpoint.
2. The ATS detector matches the URL against the patterns above and extracts the slug.
3. It makes one test fetch through the matching adapter. If jobs come back, the company is saved with its `ats_type` and `ats_slug`.
4. If no pattern matches, the company is saved as unsupported and listed for a future custom adapter.

Every adapter implements the same `JobSource` interface and returns the same normalized job format (external\_id, title, location, url, posted date if available). The rest of the system never needs to know which ATS a job came from.

## Phase 0: Setup (1-2 days)

Get the project skeleton and infrastructure running before writing any crawler logic.

- Create the Spring Boot project, with Postgres and RabbitMQ in Docker Compose and Flyway for migrations.
- Pick 5 companies on Greenhouse and 5 on Lever, and open their public job JSON in a browser to see the data shape.
- **Done when:** the app boots and connects to Postgres and RabbitMQ.

## Phase 1: Data model and one adapter (3-4 days)

Store jobs reliably and fetch them from one source.

- Tables: `company`, `job` (company\_id, external\_id, title, location, url, status, first\_seen\_at, last\_seen\_at, content\_hash) and `crawl_run`.
- Define the `JobSource` interface: `List<NormalizedJob> fetch(Company c)`.
- Implement the Greenhouse adapter first.
- **Done when:** a manual trigger fetches one company's jobs and stores them without duplicates (unique on company\_id + external\_id).

## Phase 2: Change detection (2-3 days)

Detecting what changed between crawls is the core logic, so test it heavily.

- After each fetch, diff against the database: a new ID means NEW, a missing ID means CLOSED, and a changed hash means UPDATED.
- Write unit tests for the diff logic.
- **Done when:** running the same crawl twice produces zero new jobs, and a fake removed job is marked closed.

## Phase 3: Scheduler and politeness (3-4 days)

Crawl many companies on a schedule without overloading any site or losing work.

- Add a scheduled crawl per company (a fixed interval to start), a per-domain rate limiter, timeouts, retries with backoff, a clear User-Agent and a robots.txt check.
- Put crawl tasks on RabbitMQ and have workers consume them, so the scheduler only enqueues. Workers handle their own follow-ups instead of bouncing messages between services.
- Isolate failures: one company failing must not block others, and the error is recorded in `crawl_run`.
- **Done when:** 20+ companies crawl on schedule, and a worker can be killed mid-crawl without losing or duplicating work.

## Phase 4: Second adapter and company onboarding (3-4 days)

A second adapter proves the `JobSource` interface works, and onboarding makes adding companies cheap.

- Add the Lever adapter, then a simple ATS detector that maps a careers URL pattern to an adapter.
- Build a script or endpoint that adds a company from its careers URL.
- **Done when:** a new company can be added in under a minute without writing code.

## Phase 5: Matching and notifications (4-5 days)

This phase turns raw new jobs into alerts that matter to the candidate.

- Define a candidate profile: keywords, locations, experience level and excluded terms.
- Build a matcher that scores new jobs against the profile. Start with simple keyword and rule scoring; no ML is needed.
- Add a Telegram bot notifier. Store a `notification` table with a unique key (candidate\_id + job\_id) so retries never send duplicates.
- **Done when:** a new job appearing on a watched career page reaches your phone within one crawl interval.

## Phase 6: Hardening (1 week)

This phase makes the system measurable and resilient, which is what makes it defensible in an interview.

- Add adaptive crawl frequency, so companies that post often are checked more often.
- Add metrics: crawl success rate, jobs found per day, and time from posting to notification. Expose them with Actuator and optionally Prometheus.
- Add a dead-letter queue for repeatedly failing tasks.
- Write integration tests with Testcontainers.
- **Done when:** you can show a dashboard or real numbers, plus a failure-injection test.

## Phase 7: Stretch goals

Pick one or two once Phases 0 to 6 are solid.

- A Workday or custom-site adapter, which is the hardest one.
- Cross-source deduplication of the same job.
- A simple UI to manage companies and profiles and to see matches.
- A weekly digest as an alternative to instant alerts.

## Order rules and timeline

Total effort is about 5 to 6 weeks at a steady pace alongside studies.

| Phase | Focus | Estimated time |
| --- | --- | --- |
| 0 | Setup | 1-2 days |
| 1 | Data model and one adapter | 3-4 days |
| 2 | Change detection | 2-3 days |
| 3 | Scheduler and politeness | 3-4 days |
| 4 | Second adapter and onboarding | 3-4 days |
| 5 | Matching and notifications | 4-5 days |
| 6 | Hardening | 1 week |
| 7 | Stretch goals | Optional |

Rules to stay on track:

1. Get a thin end-to-end slice (Phases 0 to 2 plus a console print of new jobs) before adding the queue.
2. Do not add the second adapter until the first is solid, because the interface's flaws show up then.
3. Write the design doc as you go: why a queue, why diffing by ID, and what you rejected.
