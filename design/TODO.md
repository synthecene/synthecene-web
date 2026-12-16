## Feature Backlog
<!-- design-graph:begin -->
| Wave | Item | Title | Kind | Status | Depends on |
|---|---|---|---|---|---|
| | [synth://root/ci-pipeline](FEAT-ci-pipeline.md) | CI pipeline: run every check on every pull request | feat | open | |
| | [synth://root/continuous-deployment](FEAT-continuous-deployment.md) | Continuous deployment: main goes live only after CI is green | feat | open | synth://root/ci-pipeline, synth://root/netlify-config-as-code, synth://root/post-deploy-smoke-test |
| | [synth://root/google-sheet-bootstrap](FEAT-google-sheet-bootstrap.md) | A script that creates the waitlist sheet and its service account | feat | open | |
| | [synth://root/netlify-config-as-code](FEAT-netlify-config-as-code.md) | Netlify site settings as code, with a drift check | feat | open | synth://root/ci-pipeline |
| | [synth://root/post-deploy-smoke-test](FEAT-post-deploy-smoke-test.md) | Smoke-test every deploy preview and the production site | feat | open | synth://root/ci-pipeline |
| | [synth://root/synth-fast-forward-main-unreachable](BUG-synth-fast-forward-main-unreachable.md) | synth: the git protocol never says how a worktree-isolated session reaches \`main\`, and the orchestrator asked the operator to run the merge | bug | open | |
| | [synth://root/synth-plan-report-not-enforced](BUG-synth-plan-report-not-enforced.md) | synth: the synthdeck task plan can go stale for many steps and nothing notices | bug | open | |
| | [synth://root/synth-reverse-centaur-expectations](BUG-synth-reverse-centaur-expectations.md) | synth: the reverse-centaur protocol does not say how clear, ordered and complete a task's steps must be, and the operator rejected the deploy task twice | bug | open | |
<!-- design-graph:end -->
