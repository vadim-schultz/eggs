---
name: Chapter C8 - Compliance documents
overview: "Draft compliance documents in docs/legal/ for the lawyer, correct the deploy runbook, and list the work package in the plans index."
id: C8
depends_on: ["C2", "C3", "C4", "C6", "C7"]
touches: ["docs/legal/", "docs/operations/deploy.md", ".plans/README.md"]
execution: chapter-implementer
isProject: false
---

# C8 - Compliance documents

**Depends on:** C2, C3, C4, C6, C7 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

`docs/legal/` holds drafts for the lawyer that match the finished behavior. The deploy runbook describes how the hosted project really changes.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants and Decided. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Per-chapter gate.
- [../legal-checklist.md](../legal-checklist.md): all of it. [../gaps-and-decisions.md](../gaps-and-decisions.md): D1, D2, D3, D7, O1, O4, O7, O8, O13.
- The merged migrations, the files in `supabase/checks/`, and `.env.example`. Write what they do, not what the plan expected.

## Coordination scope

**Add:**

- `docs/legal/processing-record.md`, `docs/legal/security-measures.md`, `docs/legal/processors.md`
- `docs/legal/requests-and-breaches.md`, `docs/legal/moderation.md`, `docs/legal/platform-tax.md`

**Edit:**

- `docs/operations/deploy.md`
- `.plans/README.md`

**Do not edit:**

- `docs/legal/texts/`: the owner owns it, and C5 reads it.
- `supabase/`, `src/`, `scripts/`, `wrangler.jsonc`, and `.env.example`: the code chapters own them.

## Work items

This chapter changes documents only, so TDD does not apply. In each step, "Red" is a check from Verification that fails before the edit.

Rules for every file in `docs/legal/`:

- Start with the line "Draft for the lawyer. This is not legal advice."
- Mark each legal fact with basis `K` in the legal checklist as "not checked". Mark basis `S` as "from secondary sources".
- Leave no placeholder. For an unknown fact, write "Not recorded" and name the chapter or question that settles it.
- C9 later records region and agreement status in `processors.md` and `processing-record.md`. Keep one clear place for each value in both files.

1. **Processing record (Art. 30) and security measures (Art. 32).**
   - Red: the activity check fails.
   - Green: name the controller and contact from `docs/legal/texts/` and O1. Add one table row for each activity in the check. Give each row its purpose, legal basis, data, data subjects, recipients, transfer outside the EU, and retention. For reports, record 12 months (O13, the C6 purge job) and the stored copy of the listing and contact text. In the measures file, list only measures that you find in the repository, such as row-level security, position rounding, and retention.
   - Refactor: state each retention period in the record only. The measures file links to it.
2. **Processors.**
   - Red: the processor check fails.
   - Green: add a row for Supabase, Cloudflare, Google sign-in, the map provider, and the geocoder from C7. Give the service, data, region, role, and agreement status. Do not assume that Google is a processor. Mark its role for the lawyer. C9 accepts the agreements, so write "not accepted" until then.
   - Refactor: link to this list from the processing record. Do not repeat it.
3. **Requests, breaches, and moderation.**
   - Red: the procedure check fails.
   - Green: describe access, deletion, and export with an answer within one month. Use the C3 functions. Describe the breach steps with the 72-hour limit. In `moderation.md`, copy the report review SQL from `supabase/checks/listing_reports.sql`. State how often the operator reviews reports, in a line that starts with "Review frequency:". The default is once each day. Add the statement of reasons and the serious crime notice. If that file has no review query, stop and report it.
   - Refactor: one numbered procedure for each case. Put shared contact details in one place.
4. **Platform tax (PStTG).**
   - Red: the tax check fails.
   - Green: record the written answer to O4, its date, its author, and its effect on retention. Without an answer, write "Open. The release is blocked." Do not decide it yourself.
   - Refactor: none expected.
5. **Deploy runbook.**
   - Red: the runbook check fails.
   - Green: replace `supabase link` and `supabase db push` in the introduction, step 1, and Subsequent deploys. The hosted project has no terminal access and no migration history. Paste each new file from `supabase/migrations/` into the SQL editor, in timestamp order. Then run its file from `supabase/checks/`. Check the catalog to see what is already applied.
   - Green: apply the SQL right after the frontend deploy (D7). Replace Cloudflare Pages with Workers Builds, as the note in step 4 states, and use `https://eierbauer.cc`. Fix "step 3 below" and "step 4 below", which point to the wrong steps. List every C7 build variable from `.env.example`, and both cron jobs of C2 and C6, by their merged names. Verify every other statement against the repository.
   - Refactor: merge the Workers Builds note into step 4. Keep one place for the SQL procedure.
6. **Plans index.**
   - Red: the index check fails.
   - Green: add a `public-release/` entry before Conventions, with a summary, a document table, and a status line, like the other entries.
   - Refactor: none expected.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Activities | Every activity of the privacy checklist has a row | A missing row fails the loop |
| Processors | All five services have a row with an agreement status | A missing service fails the loop |
| Procedures | The one month, 72 hours, review SQL, review frequency, reasons, and crime notice are present | A missing item fails the loop |
| Placeholders and drafts | Every file carries the draft line and no placeholder | A `TODO` or a file without the draft line fails |
| Tax decision | The file names PStTG and O4 | A missing file or name fails |
| Runbook | The runbook names the SQL editor and `supabase/checks/` | It still says `db push` or Cloudflare Pages |
| Plans index | The index links the work package | The link is missing |
| Owner texts | `docs/legal/texts/` is unchanged | A diff in that folder fails |

## Review gate

- Compare each activity, column, function, and cron job with the merged migrations and code.
- Confirm that no legal fact reads as checked when the checklist says otherwise.
- Confirm that no document invents a name, address, date, region, or accepted agreement.
- Confirm that no personal data of a real user appears.

## Out of scope

- Legal page texts and links: the owner and C5.
- Region record, processor agreements, and dashboard settings: C9.
- Lawyer approval and the live checks: C10.

## Verification

```bash
# Run from the repository root. Every command exits 0.
for a in 'Google sign-in' 'Listings' 'Contact text' 'Reservations' 'Seller declaration' 'Reports' 'Cloudflare logs' 'Device position' 'Map tiles' 'Place names'
do grep -q "^| $a " docs/legal/processing-record.md || { echo "missing: $a" && false ; }
done
for p in Supabase Cloudflare 'Google sign-in' 'Map provider' Geocoder
do grep -q "^| $p " docs/legal/processors.md || { echo "missing: $p" && false ; }
done
f=docs/legal/requests-and-breaches.md
grep -qi 'one month' $f && grep -qi '72 hours' $f
f=docs/legal/moderation.md
grep -q 'listing_reports.sql' $f && grep -qi 'statement of reasons' $f && grep -qi 'serious crime' $f
grep -q '^Review frequency:' $f
grep -q 'PStTG' docs/legal/platform-tax.md && grep -q 'O4' docs/legal/platform-tax.md
test "$(grep -l 'Draft for the lawyer' docs/legal/*.md | wc -l)" -eq 6
! grep -rnE 'TODO|TBD|FIXME|XXX|<[A-Za-z _-]+>' docs/legal --include='*.md' --exclude-dir=texts
grep -q 'SQL editor' docs/operations/deploy.md && grep -q 'supabase/checks/' docs/operations/deploy.md
grep -q 'VITE_MAP_TILE_URL' docs/operations/deploy.md && grep -q 'VITE_MAP_ATTRIBUTION' docs/operations/deploy.md && grep -q 'VITE_GEOCODER_URL' docs/operations/deploy.md
! grep -nE 'db push|supabase link|Cloudflare Pages|pages\.dev' docs/operations/deploy.md
grep -q 'public-release/00-architecture.md' .plans/README.md
git diff --quiet feat/plans-public-release -- docs/legal/texts
./ci.sh
```

Expected: every command exits 0, and no `missing:` line appears. A `for` loop reports only its last status, so read its output.

## Refactor report

_Pending. The implementer records the result here._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c8-compliance-docs`.
- Run the checks first and see them fail. Then commit the documents with `docs:` commits.
- Run the local gate `./ci.sh` on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
