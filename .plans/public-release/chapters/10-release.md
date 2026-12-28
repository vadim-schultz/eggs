---
name: Chapter C10 - Release
overview: "The release chapter opens the one pull request into main, applies the database changes, runs the live checks, and tags v0.3.0."
id: C10
depends_on: ["C9"]
touches: []
execution: chief-of-staff
isProject: false
---

# C10 - Release

**Depends on:** C9 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The release branch holds the whole suite, the hosted database matches it, and
the live site passes the public-release checks. One pull request from the loop
branch into `main` runs remote CI. The tag `v0.3.0` marks the release.

## Read first

- [../01-rollout.md](../01-rollout.md): the per-chapter gate and the final gate.
- The chief-of-staff git model, sections Local gate and Release. The local gate
  is defined there and only there.
- The chief-of-staff host workflow, section Release pull request.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D3, D7, O1, O3, O4.

## Coordination scope

**Add:**

- None.

**Edit:**

- None. The chief of staff records the result in the run ledger.

**Do not edit:**

- Every chapter file and every chapter branch. Each chapter is integrated before
  this chapter runs.

## Work items

The chief of staff runs every step from the repository root. The owner runs every
step in a web dashboard. No implementer runs this chapter.

### Before the pull request

1. Confirm that every run ledger row from C1 to C9, and C11, shows `done`.
2. Confirm that a lawyer approved the three legal texts and the seller
   declaration. Stop if not.
3. Confirm that question O4 has a written answer. Stop if not.
4. The owner sets the C7 build variables in the Cloudflare project settings.
   Without them the live site does not start.
5. Check out `feat/plans-public-release` and confirm a clean working tree.
6. Run `./ci.sh` and the database gate in decision D5 on the loop branch head.
   Record `local gate: ./ci.sh @ <sha>`. Stop if either fails.

### Release

7. Push with `git push -u origin feat/plans-public-release`. This is the first
   push of the suite.
8. Open the pull request with `gh pr create --base main --head
   feat/plans-public-release --title "<subject>" --body "<body>"`.
9. Watch the checks with `gh pr checks --watch`.
10. Choose a quiet time. Merge with `gh pr merge --merge`, without
    `--delete-branch`. Then run `git checkout main && git pull`.
11. Wait for the Cloudflare deploy of the merge commit.
12. The owner pastes each new migration into the SQL editor, in timestamp order:
    `20261229100000`, `20261229110000`, `20261229120000`, `20261229130000`,
    `20261229140000`. After each one, run its file from `supabase/checks/`.
    The old frontend and the new database do not match, so do this at once.

### Live checks

13. Send a signed-out, count-only request to the `listing` table. It must fail.
14. Open `/impressum`, `/datenschutz`, and `/nutzungsbedingungen` directly.
15. The owner publishes the Google consent screen with the privacy and terms
    URLs, and verifies the domain.
16. With two accounts, post, reserve, check the contact text, report, export,
    and delete an account on the live site.
17. In the browser developer tools, compare stored data and network requests with
    the privacy notice.
18. Tag with `git tag -a v0.3.0 -m "v0.3.0"` and push it with
    `git push origin v0.3.0`. The repository has no release workflow. Cloudflare
    already deployed the merge commit.

If remote CI fails:

1. Reproduce the failure locally with the command that the failed check ran.
2. Fix it on the loop branch.
3. Rerun the local gate and record the new `local gate` line.
4. Push the loop branch. This is the second remote run.
5. Ask the user before a third remote run. Push nothing until the user answers.

If a live check fails, stop. Do not tag. Report the failed step. A revert of the
merge commit restores the old frontend, but it does not undo database changes.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Local gate | `./ci.sh` exits 0 on the loop branch head | The gate fails: stop before the push. Nothing is pushed or tagged |
| Remote CI | `gh pr checks --watch` reports every check as passed before the merge | A check fails: follow the remote-failure steps |
| Database changes | Every file in `supabase/checks/` returns the expected rows | A check differs: stop, do not tag |
| Public read | The signed-out `listing` request is denied | It returns rows: stop, do not tag |

## Review gate

- Every run ledger row from C1 to C9, and C11, shows `done`, and the local gate is
  recorded on the loop branch head.
- The pull request base is `main`, and its head is the loop branch.
- The count of remote runs is recorded. A third remote run has the user's answer.
- The lawyer approval and the O4 answer are recorded in the run ledger.

## Out of scope

- Chapter implementation. The chapters own it.
- Repository settings and rulesets. The repository owner sets them.

## Verification

```bash
# Run from the repository root.
./ci.sh
gh pr view <NUMBER> --json state,mergedAt,baseRefName,headRefName,url
git tag --list 'v*'
```

Expected: `./ci.sh` exits 0. The pull request has `state` `MERGED` and
`baseRefName` `main`. `v0.3.0` appears in the list.

## Refactor report

_No refactor needed. This chapter changes no code._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`.
- Create no chapter branch. The release runs from the loop branch head.
- Commit nothing on `main`. The pull request is the only change to it.
- Do not force-push and do not skip hooks.
