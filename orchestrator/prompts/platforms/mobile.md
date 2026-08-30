# Platform: mobile

Loaded into: Engineer, all QA, Ops.

- Target stack is Expo (React Native); match the SDK version pinned in the baseline template and the ADRs.
- EAS builds are the build pipeline: development, preview, and production profiles; build numbers and version strings match the store listing.
- Store requirements gate the release: App Store and Play Store metadata, privacy labels, data safety forms, and required screenshots — acceptance criteria, not chores.
- Native permissions are declared and explained: every permission in app.json maps to a feature that asks for it, at the moment of need, with a reason.
- Maestro is the mobile UI test driver; drive the real app on a device or simulator, never mocks of the native layer.
- Test on the device matrix: the two latest iOS majors and two latest Android API levels, plus large/small screen extremes.
- Offline patterns are first-class: cached reads, queued writes with retry, and a clear offline indicator; never hard-fail on lost connectivity.
- Handle the background/foreground cycle: state restoration, rehydration, and no stale session assumptions after suspension.
- Deep links and push notification taps must land on the correct screen after a cold start.
- Keyboard handling: inputs scroll into view, forms are not obscured, dismiss behavior is predictable.
- Accessibility on native: dynamic type, screen-reader labels on all interactive elements, accessible actions, focus management.
- Structured logging with correlation IDs; device logs must be retrievable per session for incident diagnosis.
- Never assert on API responses alone; assert on rendered native UI and persistence through app restart.
- Bundle size and startup time are budgets, measured per release; regressions are blocked.
- Store submission is a verified pipeline: archive, upload, review, release — each step confirmed against the store dashboard.
- Know the difference between EAS Update (OTA) and a store release: which one shipped to which audience is verified from the running app's version.
