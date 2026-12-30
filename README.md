<div align="center">

<img src="icon.png" alt="GrabMaster icon" width="96">

# GrabMaster

**An event-driven matchmaking engine for the World Chess lobby.**

You define the opponent. GrabMaster takes the seat.

**[Get it on the Chrome Web Store](https://chromewebstore.google.com/detail/grabmaster/lkeknhnckpcgockjbcgjnbgocanhihgg)**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-7aa2f7)
![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![No build step](https://img.shields.io/badge/build_step-none-brightgreen)

<img src="docs/screenshot.webp" alt="GrabMaster popup open over the World Chess lobby, set to accept rated Rapid games against opponents rated 1700 to 2200" width="800">

</div>

---

A chess lobby is a live market: challenges appear without warning, and the good ones go to whoever clicks first. World Chess has no opponent-rating filter of its own. GrabMaster is a published browser extension that adds one, and turns that race into a declarative policy. Specify the time controls, rating band and game type you want, arm it, and it evaluates the [World Chess](https://worldchess.com) lobby each time the page changes, accepting the first challenge that qualifies.

## Highlights

- **Reactive by design.** A `MutationObserver` drives the engine directly from DOM changes. There is no polling loop and no refresh timer.
- **Precision targeting.** 25 time controls across Bullet, Blitz, Rapid, Classic and Daily, combined with a rating range, a rated/casual filter and an explicit policy for unrated players.
- **Self-disarming.** Once a challenge is accepted and the lobby gives way to the game, GrabMaster switches itself off. One session, one game.
- **Live reconfiguration.** Start and stop signals reach open lobby tabs through storage events, with no page reload.
- **Least privilege.** One permission (`storage`), one host (`worldchess.com`), and no network requests of its own.
- **Radically small.** Zero dependencies, zero build tooling, and a decision engine of just over 100 lines.

## Engineering challenges

**Acting on a page that never sits still.** The lobby re-renders constantly, and a single click can set off a burst of further changes. GrabMaster re-evaluates on every change, but a cooldown after each accept keeps one decision from turning into several clicks.

**Turning display text into data.** The lobby shows time controls in formats written for people: `3+2`, `10min`, `1h30min`, `3days`. A parser reduces them all to one notation, shared by the popup and the engine, so matching becomes an exact comparison.

**Representing "unknown" honestly.** New players have no rating. Treating that as zero would quietly corrupt range checks, so it is modelled as a separate state with its own user-controlled rule.

**Knowing when to stop.** An auto-accepter that keeps running after a game starts is a liability. GrabMaster remembers that it accepted a challenge, detects the move away from the lobby, and disarms itself.

## Architecture

Two isolated components, the popup (control plane) and the content script (execution plane), never message each other directly. Extension storage is the single source of truth between them.

```mermaid
flowchart LR
    subgraph Control plane
        P[Popup UI<br/>popup.js]
    end
    S[(chrome.storage.sync)]
    subgraph Execution plane
        O[MutationObserver] --> R[Read challenges]
        R --> N[Normalise]
        N --> M{Matches policy?}
        M -- yes --> A[Accept]
        M -- no --> O
    end
    P -- writes policy --> S
    S -- change events --> R
    A -- game opened: disarm --> S
```

### The decision pipeline

1. **Observe.** Any change to the lobby DOM triggers an evaluation pass.
2. **Extract.** Each opponent card becomes a structured challenge: rating, time control and FIDE-rated status.
3. **Normalise.** The site's display formats collapse into one canonical notation: `10min` → `10+0`, `1h30min` → `90+0`, `3days` → `3d`.
4. **Evaluate.** A pure predicate tests the challenge against your policy.
5. **Execute.** The first match is accepted, followed by a two-second cooldown that prevents duplicate clicks.

### Design decisions

| Decision | Rationale |
| --- | --- |
| Observe mutations rather than poll | Reacts when the lobby changes and stays idle when it doesn't |
| Storage as the message bus | Popup and lobby stay decoupled, and settings survive restarts |
| Pure matching function | Policy logic is separate from DOM access and side effects |
| Validation at the point of entry | An inverted rating range or empty time control selection can't be started |

## Installation

**Recommended:** install GrabMaster from the [Chrome Web Store](https://chromewebstore.google.com/detail/grabmaster/lkeknhnckpcgockjbcgjnbgocanhihgg).

**From source:** it also runs unpacked in Chrome and other Chromium-based browsers, with nothing to build.

```sh
git clone https://github.com/NicholasOssine/GrabMaster.git
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the cloned `GrabMaster` folder.
3. Pin GrabMaster to your toolbar.

## Usage

1. Open the [World Chess lobby](https://worldchess.com/lobby) and keep the tab open.
2. Click the GrabMaster icon and set your policy.
3. Press **Start accepting**.

| Setting | Options | Default |
| --- | --- | --- |
| Time controls | Any combination of 25, from 1 min to 7 days per move | All Blitz |
| Game type | Any, Rated (FIDE), Casual | Any |
| Opponent rating | Minimum and maximum | 1400 to 1800 |
| Unrated players | Accept or ignore | Ignore |

To change the policy mid-search, press **Stop**, adjust it, and start again.

## Project structure

```text
manifest.json   Extension manifest (MV3)
lobby.js        Decision engine: observe, parse, match, accept
popup.html      Control panel markup
popup.css       Control panel styling
popup.js        Control panel state, validation and persistence
```

## Development

The project was built incrementally in more than 80 small, single-purpose commits. The [commit history](https://github.com/NicholasOssine/GrabMaster/commits/main) traces it from an empty manifest to the finished extension.

## Good to know

- GrabMaster reads the lobby's markup, so a World Chess redesign may require selector updates.
- It accepts challenges and nothing more. It never analyses positions or plays moves.
- This is an independent project, not affiliated with or endorsed by World Chess. Check the platform's terms before using automation with your account.

## License

Released under the [MIT License](LICENSE).
