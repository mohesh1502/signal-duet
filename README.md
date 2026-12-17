# Signal Duet

**Save rankings** exports the local date, completed and cancelled counts, scoring rules and up to five anonymous duos. Cancellations count only when recorded by this version, including resets, leaving for the scoreboard and loss of focus. Abrupt browser termination can prevent a cancellation from being recorded.

Each lane has a distinct shape and letter. Keep the game in focus throughout a round. Switching away cancels that round without recording a result. Return to Play for a fresh start.

At the end of the round each player sees their hit points, the shared bonus, actual deductions, final team score and daily top-five position. Press Rematch for a fresh run. A held key must be released before it can score again. Pressing R discards an unfinished round. When a control has focus, Space activates that control.

[Play the game](https://mohesh1502.github.io/signal-duet/) · [Scoreboard](https://mohesh1502.github.io/signal-duet/#scores) · [Booth rehearsal](BOOTH.md)

Two players share one keyboard and a score. The aim is to coordinate, since matching both halves of a cue earns a bonus. A wrong or mistimed tap costs 80 points, down to a minimum score of zero.

This local edition keeps today's five best completed rounds on the device. Ties favor more pairs, then the earlier round. The leaderboard stores anonymous round numbers, scores and pairs. Reset cancels an unfinished round. A new local day starts a fresh board. If browser storage is blocked, the board lasts only in the current tab.

Select **Scoreboard view** between rounds to display the results. Use Back to return to play. A display on the same web origin and browser profile can also follow the `#scores` view through storage events. Use one game host. No accounts, names or remote service are required.

Run `node --test test.cjs` for the scoring boundaries, a perfect game, 100 consecutive rounds, reset, key repeat, storage failure and display synchronization checks. The hosted checks also run a scripted browser round and save a short video and screenshot for review. The demo uses automated inputs. Physical keyboard rollover and human playtesting are separate checks.

Open index.html locally. Start with Space, then tap A and S for player one and K and L for player two. Tap when the matching letter reaches the white line. Touch controls work too. A hit within 70 ms scores 100 points, within 160 ms scores 60, and completing a simultaneous pair adds 50. Press R to reset. Sound is optional and generated in the browser.

The 30-second game uses a monotonic clock, ignores keyboard repeats, and needs no account, external media, downloads or network at play time. Offline Chrome checks covered synchronized input, held-key suppression, round end, replay and narrow screen layout. Real booth playtesting remains open.

## How the booth flow was developed

Short rounds need a clear handoff to the next players. The score is calculated from elapsed time, with paired cues rewarded separately. Completed rounds feed an anonymous daily board, so the next pair can start without entering a name.

The [JetBrains IntelliJ IDEA OSS 2026.3.1 inspection](https://github.com/mohesh1502/signal-duet/actions/runs/50130922992) identified an unresolved scoreboard fragment in the HTML. The game now targets a real, focusable heading, offers a return link and moves focus back to the game. The browser rehearsal tests both directions. The IDE runs on a hosted runner with the inspection profile in the workflow. This was an automated HTML inspection. No Junie or JetBrains Air use is claimed.

Gemini Neon High suggested the controls, visual beat and repeat test. Codex implemented the prototype, tests and inspection-driven changes. The scripted recording demonstrates software behavior. It does not represent a visitor study.
