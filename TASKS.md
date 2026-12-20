# TwistedPear: work

<!-- tp-doc
lifecycle: live
audited: 2026-12-20
register: work
-->

The work list for this repository, in [Tasklines](https://github.com/curtcox/todo/blob/v0.1.0/docs/formats/tasklines.md).
Agents: see "Tracked work" in [AGENTS.md](AGENTS.md); the commands are in [docs/work-tracking.md](docs/work-tracking.md).
Add and close tasks with `npm run work:add` and `npm run work:done`, not by hand.
Each task's type and verification command live in [work/metadata.json](work/metadata.json), and `work:done` runs the command before it ticks the box.
Dependencies are written here, as `after:` (other tasks) and `needs:` (resources, listed at the end).
Finished work from before this list is in [STATUS-COMPLETE.md](STATUS-COMPLETE.md) and its companion ledgers.

- @curt Owner can:decide,review,release,secrets,ops,legal
- @claude Coding agent can:ts,js,python,kotlin,swift,rust,shell,tests,docs

## Release qualification

Short CI and nightly runs already exercise every soak path below.
The open criterion is the full planned duration, not basic implementation.
Use the plan-duration Stage 8 runner, `npm run validate:mac -- --stage 8 --plan-duration`, rather than starting the soaks one by one.
The manual commands, monitoring criteria and CI dispatch inputs are in [the Mac validation runbook](docs/mac-validation.md#stage-8--soaks-tiered) and [CI policy](docs/ci-policy.md#nightly-schedule-nightlyyml).

- [ ] Link keepalive soak ^RQ-LINK
  Evidence: Short and nightly tiers pass via `npm run test:link-soak`
  Done when: Run 1 h with `LINK_SOAK_DURATION_MS=3600000`
- [ ] Transport-node soak ^RQ-TRANSPORT
  Evidence: Short and nightly tiers pass via `npm run test:transport-node-soak`
  Done when: Run 72 h with `TRANSPORT_SOAK_DURATION_MS=259200000`
- [ ] Interface integration soak ^RQ-INTEGRATION
  Evidence: Short and nightly tiers pass via `npm run test:integration-soak`
  Done when: Run 24 h with `SOAK_DURATION_MS=86400000`
- [ ] Distribution seeder soak ^RQ-DIST
  Evidence: Short and nightly tiers pass via `npm run test:dist-soak`
  Done when: Run 24 h with `SOAK_DURATION_MS=86400000`
- [ ] Mixed-network soak ^RQ-MIXED
  Evidence: Short and nightly tiers pass via `npm run test:mixed-network-soak`
  Done when: Run 24 h with `SOAK_DURATION_MS=86400000`
- [ ] Mini-app runtime soak ^RQ-MINIAPP
  Evidence: Short and nightly tiers pass via `npm run test:miniapp-soak`
  Done when: Run 24 h with `SOAK_DURATION_MS=86400000`
- [ ] iOS simulator soak ^RQ-IOS
  Evidence: Short and nightly tiers pass via `npm run test:ios-soak:required`
  Done when: Run 24 h with `SOAK_DURATION_MS=86400000 IOS_LIFECYCLE_CYCLES=100`
- [ ] Desktop host soak ^RQ-DESKTOP
  Evidence: Short and nightly tiers pass via `npm run test:desktop-soak`
  Done when: Run 72 h with `SOAK_DURATION_MS=300000 DESKTOP_SOAK_CYCLES=864`
- [ ] `reticulum-ts` 0.1.0 release ^RQ-RETICULUM after:RQ-TRANSPORT
  Evidence: Package remains at `0.0.0`; CI-tier hardening is complete
  Done when: Tag and publish after the 72 h transport soak; update [LIMITATIONS.md](LIMITATIONS.md) §1

## Release gates

v1 is ready when every gate is done.
Gates are evidence statements, not work items: the work lives in the pipeline, [RELEASE-PLAN.md §4](RELEASE-PLAN.md#4-the-pipeline).
They stay `#planned` until their evidence exists.

- [ ] Software qualification ^G1 after:RQ-LINK,RQ-TRANSPORT,RQ-INTEGRATION,RQ-DIST,RQ-MIXED,RQ-MINIAPP,RQ-IOS,RQ-DESKTOP,RQ-RETICULUM #planned
  Every row of the Release qualification task in TASKS.md is complete (plan-duration soaks; `reticulum-ts` 0.1.0 tagged)
  Evidence source: `npm run validate:mac -- --stage 8 --plan-duration` logs; release tag
- [ ] Core device evidence ^G2 after:H1,H2,H3,H6,H7,H9,H10,H11,H18,H20,H21 #planned
  H1, H2, H3, H6, H7, H9, H10, H11, H18, H20, H21 passed and logged; LIMITATIONS §§3, 5–7 updated with measured values
  Evidence source: STATUS-HARDWARE checklists
- [ ] Safety bar: abuse ladder holds L3 ^G3 #planned
  L0–L3 rungs green per [docs/abuse-resistance-loop.md](docs/abuse-resistance-loop.md): escrow/recovery + quorum oracles clean under colluding relays and compromised host; every genuine finding fixed with a committed reproducer
  Evidence source: `conformance/sim-campaign/artifacts/report.json`; `conformance/sim-regressions/`
- [ ] Trust loop verified end-to-end ^G4 after:H9,H11 #planned
  On real devices, a user can: see an app's source before running, verify author signature, review requested capabilities and reasons, grant/deny, and revoke — and an unsigned/tampered/over-reaching package is refused (hostile-app suites + H9/H11 on device)
  Evidence source: `test:hostile-apps` + H-register logs
- [ ] Packaging and provenance ^G5 after:H12 #planned
  Versioned, signed artifacts for every shipped target; macOS notarized (needs H12 account); install docs match a from-scratch install on a clean machine
  Evidence source: Release artifacts + walkthrough log
- [ ] Docs tell the truth ^G6 after:G1,G2,G3,G4,G5 #planned
  LIMITATIONS reflects final measured values; README/Handbook install paths verified; release notes state what is verified vs experimental
  Evidence source: Doc review against G1–G5 evidence
- [ ] Human-layer resistance ^G7 #planned
  The trust UI survives adversaries who target the user, not the system: spoofing-resistance fixtures prove a mini-app cannot imitate host chrome or grant dialogs; deception/impersonation abuse verbs sit in the campaign coverage cube with clean oracles; automated UI invariants prove "who is involved" and capability status are reachable from every mini-app screen; a11y scans gate green on trust-critical surfaces; scripted comprehension sessions with outside testers pass their pre-committed thresholds
  Evidence source: `test:hostile-apps` + `test:ui-invariants` tiers; campaign report; tester session logs (S3, S6–S7)

## Backlog

Work that does not wait on hardware, an account or a real multi-machine network.

- [ ] TLA+ amendment twin cross-checked against the policy evaluator ^POL-7-FORMAL
  Evidence: Design: [SPEC-POLICY](specs/spec-policy/spec.md), normative artifacts
  Builds on POL-2-AMEND, already done.
- [ ] Reinstall recovery and backup-laundering tests for sealed policy ^POL-8-RECOVERY
  Evidence: Design: [user policy plan](docs/user-policy-plan.md) §9.4
  Builds on POL-3-SEAL, already done.
- [ ] Desktop, mobile, and web app-data export and restore chrome ^DATA-3-CHROME
  Builds on DATA-2-RESTORE, already done.
- [ ] Signed dataVersion and pre-launch mini-app migration sandbox ^DATA-4-MIGRATION
- [ ] Recovery-word presentation for mini-app archive keys ^DATA-5-RECOVERY
  Builds on DATA-1-ARCHIVE, already done.
- [ ] tp trace shrink and trace-backed regression tests ^TRACE-5-SHRINK
  Builds on TRACE-3-REPLAY, TRACE-4-SEALED, already done.
- [ ] Desktop mini-app recording chrome and persistent indicator ^TRACE-6-CHROME
  Builds on TRACE-4-SEALED, already done.
- [ ] Migrate shared-state Cookbook apps to storage:sync ^SYNC-6-COOKBOOK
  Builds on SYNC-5-HOSTILE, already done.
- [ ] Derived focus order in SPEC-PRESENT layout vectors ^AX-6-FOCUS
  Builds on AX-5-RATCHET, already done.
- [ ] Manifest-declared, host-evaluated mini-app launch triggers ^FAC-LAUNCH-TRIGGERS
- [ ] Signed content-addressed shared library packages ^FAC-SHARED-LIBS
- [ ] Host-owned contact and peer picker chrome ^FAC-PEER-PICKER
- [ ] tp snapshot author workflow for widget and accessibility goldens ^FAC-GOLDEN-SNAPSHOTS
  Builds on AX-3-TREE, already done.
- [ ] Packaged local multi-peer devnet for app authors ^FAC-DEVNET
- [ ] Advisory capability minimizer in tp pack ^FAC-CAP-MINIMIZER
- [ ] Opt-in publisher-directed crash reports over LXMF ^FAC-CRASH-REPORTS
  Builds on TRACE-4-SEALED, already done.
- [ ] Wire linked mode and sibling-decision chrome into shipping hosts ^ID-HOST-WIRING
  Builds on ID-LINKED-MODE, ID-SIBLING-CHROME, already done.
- [ ] Require full app source in the signed package ^APPR-SOURCE-IN-PACKAGE
- [ ] Typed lint ratchet scans the gitignored built web worker bundle ^TYPED-LINT-BUILT-WORKER
- [ ] Subset capability grants cannot launch: optional is dropped in the devstudio packaging path ^BUG-DEVSTUDIO-SUBSET-GRANT
- [ ] ios-sim apps-channel-isolation regressed after the per-host confirmation limiter ^BUG-IOS-CHANNEL-ISOLATION
- [ ] test:handbook times out waiting for the handbook title to render ^BUG-HANDBOOK-RENDER-TIMEOUT
- [ ] Pages publishes 68 of 71 gates, so three can never be refreshed by import ^QL-GATE-PUBLISH-GAP
- [ ] Derive the applet chapter map from the content markers instead of maintaining it by hand ^QL-APPLET-CHAPTER-DERIVE
- [ ] Evidence lists cite generated files, so work:audit reports perpetual drift ^QL-EVIDENCE-GENERATED-FILES
- [ ] Committed Freenet contract wasm is stale and only reproducible on a GitHub runner ^BUG-FREENET-ARTIFACT-REPRO
- [ ] Per-gate outcome history backfilled from ci-metrics, split real / flake / infrastructure ^QL-CHECK-OUTCOMES
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §1
- [ ] checks:cost — per-gate cost, yield, supervision, and the tier the numbers justify ^QL-CHECK-COST-REPORT after:QL-CHECK-OUTCOMES
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §1
  Builds on QL-CHECK-RUN-HISTORY, already done.
- [ ] daily, weekly and monthly gate tiers declared in the registry and expanded into schedules ^QL-CHECK-TIERS
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §2
- [ ] Placement audit: propose tier moves from measured cost and yield, with the irreversibility list ^QL-CHECK-PLACEMENT-AUDIT after:QL-CHECK-COST-REPORT,QL-CHECK-TIERS
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §3
- [ ] Pack the PR gate matrix into duration-ordered serial lanes and record the weighted-minute delta ^QL-CHECK-SERIAL-LANES after:QL-CHECK-COST-REPORT
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §5
- [ ] Remove the unit/coverage double traversal — 76.2% of the last recorded base check ^QL-CHECK-COVERAGE-REUSE
  Evidence: Measured: [agent session performance](docs/agent-session-performance.md)
- [ ] Unattended gate runs: streamed output, heartbeats, fail-fast, preserved exit codes, resume ^QL-CHECK-UNATTENDED
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §6
- [ ] checks:review and the merge/daily/weekly/monthly review cadence ^QL-CHECK-REVIEW-LOOP after:QL-CHECK-PLACEMENT-AUDIT
  Evidence: Plan: [check efficiency](docs/check-efficiency-plan.md) §review-cadence
- [ ] Survey tools that would have flagged the duplication, boilerplate and gate-gaming found in the Dec 2026 architecture review; record the adopt/reject decision for each ^QL-ARCH-DETECTOR-SURVEY
- [ ] Gate: fail when canonical byte helpers (concatBytes, hex encode/decode, bytes equality) are defined outside their home module ^QL-ARCH-HELPER-SINGLE-DEF
- [ ] Gate: refuse part-N / extracted-N filenames and re-export-only shell modules as the fix for a size limit ^QL-ARCH-SPLIT-NAME-RULE
- [ ] Gate: detect repeated structural shapes (empty-state step machines with reader helpers) and ratchet their count down ^QL-ARCH-BOILERPLATE-SHAPE
- [ ] Gate: stricter clone detection (lower min-tokens, renamed-identifier clones) on changed files only ^QL-ARCH-CLONE-NEW-CODE
- [ ] Gate: flag wire/format constants (signature, hash, key sizes) that are declared in more than one module ^QL-ARCH-CONSTANT-DUP
- [ ] Release: record an architecture-health trend (helper copies, empty machines, split files, clone pairs, shell modules, policy-file count) and fail release qualification if any grew since the last release ^QL-ARCH-RELEASE-TREND after:QL-ARCH-HELPER-SINGLE-DEF,QL-ARCH-SPLIT-NAME-RULE,QL-ARCH-BOILERPLATE-SHAPE,QL-ARCH-CLONE-NEW-CODE,QL-ARCH-CONSTANT-DUP
- [ ] Consolidate concatBytes, hex and bytes-equality helpers into one low-level module and remove the ~23 + ~70 copies ^QL-ARCH-DRY-BYTES after:QL-ARCH-HELPER-SINGLE-DEF
- [ ] Declare wire/format size constants once (ideally in a specs/ registry with generated TS) and import them everywhere else ^QL-ARCH-DRY-CONSTANTS after:QL-ARCH-CONSTANT-DUP
- [ ] Design a generic gate combinator (or declarative gate table) to replace hand-written empty-state protocol machines; migrate announce-framing as the pilot ^QL-ARCH-GATE-COMBINATOR
- [ ] Migrate the remaining ~475 empty-state machines to the gate combinator and remove the ~790 'no ad-hoc reads' history comments ^QL-ARCH-GATE-MIGRATE after:QL-ARCH-GATE-COMBINATOR,QL-ARCH-BOILERPLATE-SHAPE
- [ ] Re-split the 119 part-N / extracted-N files along real boundaries and delete the re-export shells ^QL-ARCH-RECOMPOSE-SPLITS after:QL-ARCH-SPLIT-NAME-RULE,QL-ARCH-GATE-MIGRATE
- [ ] Drain jscpd clone pairs, starting with packages/protocol (79) and apps/harness-mobile (53) ^QL-ARCH-DRAIN-CLONES after:QL-ARCH-DRY-BYTES
- [ ] Consolidate the ~55 root policy/baseline JSON files and gate npm scripts behind one declared gate manifest that checks.json, ratchets:rank and the scripts derive from ^QL-ARCH-GOVERNANCE-CONSOLIDATE
- [x] Convert work tracking to Tasklines (TASKS.md + the tasklines CLI from curtcox/todo), following its docs/adopting-tasklines.md ^QL-TASKLINES-CONVERT done:2026-12-20
  Evidence: `TASKS.md`, `scripts/doc-audit/tasklines.mjs`, `docs/work-tracking.md`
- [ ] Regenerate the worklet bundles after the todo devDependency was added to package.json ^BUG-WORKLET-BUNDLE-REGEN
  Evidence: apps/host-desktop/worklet/worklet.bundle embeds the root package.json (conformance/bare-interop and freenet-spike resolve #package to it), so adding the todo devDependency for Tasklines makes it stale. The cloud container where the change was made cannot reproduce CI's bundle output: regenerating on the unchanged commit already changes about 11,000 lines. Run npm run generated:update on a dev machine or in CI and commit the result.

## Blocked backlog

Plan work that cannot start until an external prerequisite arrives: repository administration, signing credentials, authorization for an irreversible public write, or a physical device.
Each names the prerequisite with `needs:`, so `npm run work:list` shows it as blocked; the day its resource task is ticked, every task waiting on it becomes actionable at once.

- [ ] Successful aggregate CI run covering all 23 PR gates ^SA-CI-AGGREGATE needs:repo-admin
- [ ] Require only ci-green in branch protection ^SA-BRANCH-PROTECTION after:SA-CI-AGGREGATE needs:repo-admin
- [ ] Confirm the nightly advisory job under the expiring vite exception ^SA-NIGHTLY-ADVISORY after:SA-CI-AGGREGATE needs:repo-admin
- [ ] Confirm the first grouped Cargo Dependabot pull request ^SA-CARGO-DEPENDABOT after:SA-CI-AGGREGATE needs:repo-admin
- [ ] Record the formatting-only commit in .git-blame-ignore-revs ^SA-BLAME-IGNORE after:SA-CI-AGGREGATE
- [ ] Live-network F1 publish/install and the S2 100-sample series ^FN-E1-LIVE-EVIDENCE needs:public-network-approval
- [ ] S7 write half — real-app interoperability ^FN-E2-WRITE-INTEROP needs:public-network-approval
- [ ] Choose and complete the Freenet node distribution posture ^FN-F-DISTRIBUTION needs:code-signing,apple-developer-account
- [ ] Minimal physical-device confirmation for mobile Freenet claims ^FN-DEVICE-CONFIRM needs:android-phone-1,iphone
- [ ] Calibrate the social and economic models before using their numbers ^SIM-D-CALIBRATE-MODELS after:H4
- [ ] Complete physical, browser-network, and soak evidence for local peer discovery ^LPD-EXTERNAL-EVIDENCE after:H14,H18,H23

## Hardware

Device-, account- and real-network-gated evidence campaigns.
The procedures, the acquisition order and what each campaign clears are in [STATUS-HARDWARE.md](STATUS-HARDWARE.md).

- [ ] 1 Android phone ^H1 needs:android-phone-1
  Phases: 2
  Clears: M0 device slice, M1 device benchmarks, M2 backgrounding (basic)
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h1--single-android-phone).
- [ ] 2 Android phones ^H2 needs:android-phone-1,android-phone-2,lan
  Phases: 2, 3, 4
  Clears: M3 real WiFi AutoInterface; M5 S3 BLE throughput + BLE-only LXMF 1 h
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h2--two-android-phones-on-wifi).
- [ ] Aggressive-OEM Android ^H3 needs:android-phone-2
  Phases: 2
  Clears: M2 foreground service 8 h under battery manager
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h3--aggressive-oem-battery-manager).
- [ ] RNode pair ^H4 needs:rnode-pair,android-phone-1
  Phases: 2, 3, 5, 6
  Clears: M6 USB/BLE RNode; LoRa E2E
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h4--rnode-pair-lora).
- [ ] iPhone (optional Phase 2) ^H5 needs:iphone #deferred
  Phases: 2
  Clears: None required — simulator sufficed for M8
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h5--iphone-phase-2-only).
- [ ] Android + desktop on LAN ^H6 needs:android-phone-1,lan
  Phases: 3
  Clears: M7 install from desktop seeder over AutoInterface
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h6--desktop-seeder-install-over-lan-autointerface).
- [ ] 2 Android phones ^H7 after:H2 needs:android-phone-1,android-phone-2
  Phases: 3
  Clears: M7 BLE-only budget package install
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h7--ble-only-package-install).
- [ ] RNode pair ^H8 after:H4 needs:rnode-pair
  Phases: 3
  Clears: M4 live budget rule (block bulk / allow tiny over LoRa)
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h8--rnode-live-budget-rule).
- [ ] 2 Android phones ^H9 after:H2 needs:android-phone-1,android-phone-2
  Phases: 4
  Clears: Chat example LXMF over BLE-only, sandboxed
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h9--chat-example-over-ble-only).
- [ ] Android + desktop on LAN ^H10 needs:android-phone-1,lan
  Phases: 4
  Clears: File-drop phone↔desktop over AutoInterface
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h10--file-drop-phonedesktop-over-autointerface).
- [ ] Mid/low-tier Android ^H11 needs:android-phone-1
  Phases: 4
  Clears: M2 watchdog tuning on weak hardware
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h11--watchdog-on-weak-hardware).
- [ ] Paid Apple Developer account ^H12 needs:apple-developer-account
  Phases: 5
  Clears: Multicast entitlement filed; device signing
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h12--paid-apple-developer-account).
- [ ] 1 iPhone ^H13 needs:iphone
  Phases: 5
  Clears: M0–M2 device slices, permission prompts, background measurements
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h13--iphone-dev-build).
- [ ] iPhone + Android ^H14 needs:iphone,android-phone-1
  Phases: 5
  Clears: M4 BLE 1 h incl. iOS background; visibility matrix
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h14--iphone--android-ble).
- [ ] iPhone + desktop + Android on WiFi ^H15 needs:iphone,android-phone-1,lan
  Phases: 5
  Clears: M3 Bonjour/multicast on real LAN
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h15--real-lan-discovery-iphone).
- [ ] iPhone + RNode ^H16 after:H4 needs:iphone,rnode-pair
  Phases: 5
  Clears: M4 RNode BLE + LoRa E2E from iOS
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h16--iphone--rnode).
- [ ] Windows 10/11 ^H17 needs:windows-machine
  Phases: 6
  Clears: host-desktop install + full loop
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h17--windows-1011).
- [ ] 2 desktops + phone (+ iPhone) on WiFi ^H18 needs:second-desktop,android-phone-1,lan
  Phases: 6
  Clears: Real LAN discovery, desktop seed install, transport routing
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h18--real-wifi-lan-2-desktops--phone).
- [ ] RNode pair + desktop USB ^H19 after:H4 needs:rnode-pair
  Phases: 6
  Clears: Desktop USB serial gateway, LoRa E2E
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h19--rnode-usb-gateway-desktop).
- [ ] Always-on Linux server ^H20 needs:linux-server
  Phases: 6
  Clears: 2-week unattended `tp node` run
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h20--always-on-server-2-weeks).
- [ ] 1 Android phone + desktop ^H21 needs:android-phone-1,lan
  Phases: D
  Clears: Handbook device-gated probes (BLE / AutoInterface) + cross-device report diff
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h21--handbook-device-gated-probes-phone--desktop).
- [ ] RNode pair + phone ^H22 needs:rnode-pair,android-phone-1
  Phases: D
  Clears: Handbook RNode serial applet pass on hardware
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h22--handbook-rnode-probe-phone--rnode).
- [ ] 2 phones + real ntfy service ^H23 needs:android-phone-1,android-phone-2,ntfy-service
  Phases: Relay
  Clears: Optical/acoustic/ntfy loopback, mixed-media relay, permission and attribution evidence
  Runbook: [STATUS-HARDWARE.md](STATUS-HARDWARE.md#h23--relay-physical-media-and-live-ntfy-evidence).

## Optional

Outside the release exit criteria, and deliberately unnamed: tasks without a `^name` are not tracked by `work:next` or `work:check`.

- [ ] Node-to-node propagation peering !low #optional
  Use `lxmd` for meshed stores; the built-in node supports client sync
- [ ] React reconciler renderer !low #optional
  The declarative widget renderer is the supported v1 UI
- [ ] BLE and WebSocket spec community review !low #optional
  Drafts and publication checklist are ready; submission is a manual community step
- [ ] Reader-guide capture completion !low #optional
  102 of 113 referenced images are real desktop/browser host/runtime captures; 11 remain (emulator, simulator, radios, or a physical handset) and are listed per guide
- [ ] Unified peer discovery and connection !low #optional
  Software landed: invitation/pairing, `peer:connect` SDK/broker, and desktop/native/web trusted chrome adapters (manual, QR, audio, ntfy, WebRTC/Reticulum, BLE).
  Disposable self-hosted ntfy rendezvous evidence is automated (`npm run test:ntfy-service`).
  Remaining: physical/browser evidence gates and browser LP2P
- [ ] Device I/O and sensors for mini-apps !low #optional
  Plan phases 1–7 landed in software: registry, Device Manager, SDK (`inventory`/`diagnostics`/`open`/`close`/`read`/`write`/`stream`), derived+raw sensors, actuators, sidecar, admission, remote acquisition, NFC payment AID blocklist, biometric assertions, scalar sensors, [device-class runbook](docs/device-class-runbook.md).
  Host Hardware access chrome is wired on desktop/android/ios/web.
  Desktop/web bridge location/camera/microphone plus browser battery/tts/haptics; native mobile bridges location/camera/haptics.
  Preview surfaces are host-rendered without sandbox pixel round-trip.
  SPEC-DEVICE session machine has TLA+ + Layer-3 vectors (`npm run formal:device-session`).
  Remaining: more Expo drivers (motion/battery), hardware-gated evidence, full InterfaceManager ownership on shipping hosts
- [ ] Realtime peer media (`line-check`) !low #optional
  Core software landed: app-scoped link observation and bounded probes; expiring two-sided readiness; host-authored outbound share offers; fail-closed five-plane egress binding and receive-side host sinks; corrected admission plus backpressure adaptation; `TPD2` timestamps, clock/jitter primitives, encoding profiles and codec Effects boundary; foreground-only signed invite routing; Line Check cookbook app; SPEC-STREAM executable/TLA+/trace/vector cross-check (`npm run formal:stream`).
  Peer routes on desktop, mobile, and web meter delivered bytes through `meterHostPeerRoute`, so a link summary reports `observed` only once something was measured and stays `declared`/low-confidence otherwise.
  Shipping hosts own a persistent `lxmf.delivery` destination via `createHostLxmfDelivery` (desktop 60s re-announce; mobile/web announce-once + resume) so invitations raise chrome without a mounted peer control agent.
  `PlaneStreamEgressFactory` now opens WebRTC / Pears-bulk / Reticulum via the peer-route bridge and CAS for derived snapshots, a live Pears Hyperdrive append path for latency-tolerant rungs, SPEC-STREAM admission of `cas-snapshot` when no live plane has supply, and a WebRTC media-track opener (`createWebRtcMediaTrackPlaneOpener` / `createDelegatedWebRtcMediaPlaneOpener` / `WebRtcRouteController.attachTrack`) preferred over the data-channel path; web and desktop hosts wire `openWebRtcMediaPlane` so Chromium `getUserMedia`+`addTrack`/`replaceTrack` feeds the plane table (desktop also offers WebRTC candidates beside Reticulum via [apps/host-desktop/src/renderer/peer-webrtc-bridge.js](apps/host-desktop/src/renderer/peer-webrtc-bridge.js)).
  Two headless peers on one Mac complete a decoded readiness exchange, a measured active probe, a signature-verified `session-invite` raised into host chrome, post-accept PCM call media round trips (`accept-invite` / `send-call` → `calls` in the proof), and derived+PCM `TPD2` carrier round trips (`npm run test:local-multipeer`); the ladder collapses, settles, and recovers across four adversarial link profiles and four transport classes (`npm run test:sim-media-ladder`); share grant/revoke/expiry/restart/indicator, invite accept/decline, and the invite → call → degrade → kill → revoke chrome arc are driven through the shipping desktop renderer (`npm run test:share-policy`); Maestro share-policy flow is authored (`.maestro/share-policy.yaml`, skippable `test:ios-sim:share-policy` / `test:android-emulator:share-policy`); `test:webrtc-gui-call` and `test:webrtc-gui-call:web` record desktop↔desktop and web↔web WebRTC track bytes after invite accept; both also record WebCodecs Opus encode/decode/speaker play (`callsOpusDuplex`) with voice-duplex AEC constraints on track attach.
  Android `PeerAudioModule` now mirrors iOS PCM play/record plus `recordVoicePcm16` AEC/NS/AGC.
  `LOCAL_MULTIPEER_REQUIRED=1 npm run test:local-multipeer -- --peers=hub,ios` (also `npm run test:local-multipeer:ios`) records hub↔iOS simulator discovery, readiness, probes, invites, post-accept call media, and realtime carriers (2026-08-01).
  Native mobile depends on `react-native-webrtc` + @config-plugins/react-native-webrtc (recorded in [apps/harness-mobile/package.json](apps/harness-mobile/package.json)) with `registerGlobals` on native boot; worklet wires `openWebRtcMediaPlane` plus WebRTC beside Reticulum.
  `LOCAL_MULTIPEER_REQUIRED=1 npm run test:webrtc-gui-call:ios` records desktop↔iOS simulator WebRTC track bytes after invite accept (`callsWebRtc`, 2026-08-01).
  Android Maestro share-policy grant/revoke/expiry/restart is recorded on Medium_Phone (`SHARE_POLICY_REQUIRED=1 npm run test:android-emulator:share-policy`, 2026-08-01).
  `npm run test:local-multipeer:android` records hub↔Android emulator discovery, readiness, probes, invites, post-accept call media, and realtime carriers after [apps/harness-mobile/scripts/link-bare-addons.mjs](apps/harness-mobile/scripts/link-bare-addons.mjs) links bare-tcp addons into bare-kit with `needs: [libbare-kit.so]` (Pixel_8_API_35, 2026-08-02).
  `npm run test:webrtc-gui-call:android` records desktop↔Android `callsOpusDuplex` (bundled-opus host encode/decode/PeerAudio play + cross-peer TPD2) and desktop-originated `callsWebRtc` (416 outbound RTP bytes + voice-duplex AEC, 2026-08-02); `npm run test:webrtc-gui-call:android-offer` records Android-originated `callsWebRtc` (1041 outbound RTP + voice-duplex AEC) and android→desktop Opus duplex on Pixel_8_API_35 (2026-08-02).
  Emulator software exits for realtime media are complete; hardware/network evidence remains in STATUS-HARDWARE
- [ ] Freenet integration !low #optional
  F1–F5 software advanced on the [simulator-first plan](docs/freenet-simulator-first-work-plan.md): S4 browser unsupported by policy; Android/iOS BareKit probes require recorded `wasmExecuted` (still probe-ready until emulator/sim record); paced local-cross-node S2 100-sample series; F2 notify reconciliation + distinct-node F2 (HDLC + announce/LXMF)/F3 runner (CI smoke); user-supplied-binary supervisor (CI); mobile remote-node grant chrome wires Bare worklet contract, packet-tunnel, and Freenet-backed LXMF `PropagationServer` role with Maestro probes (disclosure/refusal/revoke/write-confirm/unavailable/reconnect); packaging posture = user-supplied supervised binary.
  Remaining: live S2/S7 write auth, signing/embedding, recorded simulator BareKit evidence, physical BareKit confirmation.

## Resources

External prerequisites: hardware, accounts, a real LAN.
Each is a `#resource` task that `gives:` a capability; tasks that `needs:` it wait until @curt ticks it.
Resource tasks are not work items: `work:next` never proposes them.

- [ ] 1 used Android phone (API 31+, USB host) ^res-android-phone-1 gives:android-phone-1 who:curt #resource #external
- [ ] 2nd Android phone, different OEM if possible ^res-android-phone-2 gives:android-phone-2 who:curt #resource #external
- [ ] Paid Apple Developer account (multicast entitlement, device signing) ^res-apple-developer-account gives:apple-developer-account who:curt #resource #external
- [ ] Developer ID and Windows code-signing credentials for redistributing binaries ^res-code-signing gives:code-signing who:curt #resource #external
- [ ] 1 iPhone (borrowed is fine) ^res-iphone gives:iphone who:curt #resource #external
- [ ] Real Wi-Fi LAN with two or more machines ^res-lan gives:lan who:curt #resource #external
- [ ] Spare always-on Linux box ^res-linux-server gives:linux-server who:curt #resource #external
- [ ] Disposable self-hosted ntfy topic reachable from two phones ^res-ntfy-service gives:ntfy-service who:curt #resource #external
- [ ] Explicit approval to publish irreversible metadata to the live Freenet network ^res-public-network-approval gives:public-network-approval who:curt #resource #external
- [ ] GitHub repository administration plus a pushed aggregate CI run ^res-repo-admin gives:repo-admin who:curt #resource #external
- [ ] RNode pair (LoRa) with USB and BLE ^res-rnode-pair gives:rnode-pair who:curt #resource #external
- [ ] 2nd desktop or laptop for LAN tests ^res-second-desktop gives:second-desktop who:curt #resource #external
- [ ] Windows 10/11 machine ^res-windows-machine gives:windows-machine who:curt #resource #external
