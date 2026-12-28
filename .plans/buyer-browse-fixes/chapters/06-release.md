---
name: Chapter C6 - Release
overview: "The release chapter opens one pull request from the loop branch into main and tags the release after the remote checks pass."
id: C6
depends_on: [C1, C2, C3, C4, C5]
touches: []
execution: chief-of-staff
isProject: false
---

# C6 - Release

**Depends on:** [C1](01-expiry-guard.md), [C2](02-fixed-radius.md), [C3](03-current-place.md), [C4](04-seller-current-place.md), [C5](05-live-schema-parity.md) · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The release branch `main` holds the whole suite after this chapter. One pull request from `feat/plans-buyer-browse-fixes` into `main` runs remote CI. A tag on the merged commit starts the release workflow. Cloudflare deploys the frontend from `main`.

## Read first

- [../01-rollout.md](../01-rollout.md): the per-chapter gate and the final gate.
- The chief-of-staff git model, sections Local gate and Release. The local gate is defined there and only there.
- The chief-of-staff host workflow, section Release pull request.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D9 (the local gate is `./ci.sh`) and D11 (the tag).

## Coordination scope

**Add:**

- None.

**Edit:**

- None. The chief of staff records the result in the run ledger.

**Do not edit:**

- Every chapter file and every chapter branch. Each chapter is integrated before this chapter runs.

## Work items

The chief of staff runs every step, from the repository root. No implementer runs this chapter.

1. Confirm that C1 to C5 show `done` in the run ledger, and that O2 is answered or its default is recorded.
2. Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`, and confirm that its working tree is clean.
3. Run the local gate on the loop branch head with `./ci.sh`. Record `local gate: ./ci.sh @ <sha>` in the run ledger. Stop when it fails.
4. Ask the user to confirm the release, the tag name, and the push. Ask in a paragraph of its own. Push nothing until the answer comes.
5. Push the loop branch with `git push -u origin feat/plans-buyer-browse-fixes`. This is the first push of the suite.
6. Open the pull request into `main` with `gh pr create --base main --head feat/plans-buyer-browse-fixes --title "<subject>" --body "<body>"`.
7. Watch the remote checks with `gh pr checks --watch`. This is the remote run.
8. Merge the pull request with `gh pr merge --merge`, without `--delete-branch`. Then run `git checkout main && git pull`.
9. Tag the release with `git tag -a v<VERSION> -m "v<VERSION>"` and push it with `git push origin v<VERSION>`. The tag starts the release workflow.

If remote CI fails:

1. Reproduce the failure locally with the command that the failed check ran.
2. Fix it on the loop branch.
3. Rerun the local gate and record the new `local gate` line.
4. Push the loop branch. This is the second remote run.
5. Ask the user before a third remote run. Push nothing until the user answers.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Local gate | `./ci.sh` exits 0 on the loop branch head | The gate fails: stop before the push. Nothing is pushed or tagged. |
| Remote CI | `gh pr checks --watch` reports every check as passed before the merge | A check fails: follow the remote-failure steps in Work items. |
| Live site after release | The user sees the 5 km Ort row and no expired listing | A regression: record it in the ledger and ask the user before any further change. |

## Review gate

- Every chapter row in the run ledger shows `done`, and the local gate is recorded on the loop branch head.
- The pull request base is `main`, and its head is `feat/plans-buyer-browse-fixes`.
- The number of remote runs is recorded. A third remote run has the user's answer.

## Out of scope

- Chapter implementation: the chapters own it.
- Repository settings and rulesets: the repository owner sets them.
- Changing the hosted database again: C5 owns it.

## Verification

```bash
# Run from the repository root.
./ci.sh
gh pr view <NUMBER> --json state,mergedAt,baseRefName,headRefName,url
git tag --list 'v*'
```

Expected: `./ci.sh` exits 0. The pull request has `state` `MERGED` and `baseRefName` `main`. The new tag appears in the list.

## Refactor report

_Not applicable. This chapter changes no code._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`.
- Create no chapter branch. The release runs from the loop branch head.
- Commit nothing on `main`. The pull request is the only change to it.
- Do not force-push and do not skip hooks.
