# @ledgerhq/device-management-kit-devtools-ui

## 2.0.0

### Major Changes

- [#2139](https://github.com/LedgerHQ/device-sdk-ts/pull/2139) [`53ac094`](https://github.com/LedgerHQ/device-sdk-ts/commit/53ac094b5a5123482f5798238947f9390162f372) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Rebuild the dashboard with Lumen, follow the system dark mode and rework the Inspector around an APDU list

### Minor Changes

- [#2139](https://github.com/LedgerHQ/device-sdk-ts/pull/2139) [`3c53f15`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c53f156c8a5d58942e0781879b2b5875ef03935) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Explain selected logs or APDUs with Claude in an AI panel, which replaces the split view

- [#2139](https://github.com/LedgerHQ/device-sdk-ts/pull/2139) [`c113b83`](https://github.com/LedgerHQ/device-sdk-ts/commit/c113b8374dc9a35fd536239c1857337316a9dc01) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Offer to create a Jira ticket when the AI analysis finds a real bug

- [#2139](https://github.com/LedgerHQ/device-sdk-ts/pull/2139) [`db686f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/db686f44a1758c7de65f6837a15a0bd9e3c6abf0) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a button that opens the mock server website on the app's session when the app uses the mock server transport

- [#2139](https://github.com/LedgerHQ/device-sdk-ts/pull/2139) [`4d219a7`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d219a7ecae73c813f4c116fdd7745690392a75a) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Show the mock server device screen in the Inspector

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2152](https://github.com/LedgerHQ/device-sdk-ts/pull/2152) [`2c24c78`](https://github.com/LedgerHQ/device-sdk-ts/commit/2c24c789254f7b11bd13a4fa8cb0ef81fd0f8919) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Show one APDU sender after switching between Inspector sessions

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`69a34e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/69a34e72d0bbe41da13b199eebbf4b51053d30b8), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917), [`4d219a7`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d219a7ecae73c813f4c116fdd7745690392a75a)]:
  - @ledgerhq/device-mockserver-react@0.1.2
  - @ledgerhq/device-management-kit@1.14.0
  - @ledgerhq/device-management-kit-devtools-core@1.2.0

## 1.1.1

### Patch Changes

- [#1360](https://github.com/LedgerHQ/device-sdk-ts/pull/1360) [`e8e503b`](https://github.com/LedgerHQ/device-sdk-ts/commit/e8e503b02b18401cf8967700ff36d8f927330c12) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add repository field to devtools package.json files

- Updated dependencies [[`e8e503b`](https://github.com/LedgerHQ/device-sdk-ts/commit/e8e503b02b18401cf8967700ff36d8f927330c12)]:
  - @ledgerhq/device-management-kit-devtools-core@1.1.1

## 1.1.0

### Minor Changes

- [#1251](https://github.com/LedgerHQ/device-sdk-ts/pull/1251) [`a73bc9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a73bc9f661377a0a5f9c4794dc9fe13b0102d0ca) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add DevToolsDmkInspector for device session inspection and control

  **devtools-core:**

  - New `DevToolsDmkInspector` module enabling bi-directional communication between client app and dashboard
  - Device discovery: passive listening and active discovery from the dashboard
  - Device session actions: disconnect sessions, send raw APDU commands
  - DMK configuration: view and set Manager API provider
  - Exports command types and message types for type-safe communication

  **devtools-ui:**

  - New Inspector screen with device sessions list and live state updates
  - Device discovery UI with listening/discovering controls
  - APDU sender for debugging raw device communication
  - Split view mode to display Logger and Inspector side-by-side with draggable divider
  - Debug drawer for raw message inspection
  - Navigation bar with tabs for Logger, Inspector, and split modes

  **devtools-rozenite:**

  - Fix bidirectional handshake to ensure messages flow correctly regardless of initialization order

- [#1276](https://github.com/LedgerHQ/device-sdk-ts/pull/1276) [`58831d8`](https://github.com/LedgerHQ/device-sdk-ts/commit/58831d8bb67c3bed4de4cb6b43e968f76c3cbeb6) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Enhance logger with filter, search, and improved table UX

  - Add filter input with syntax support: plain keywords (case-insensitive), negation (`-keyword`), and regex (`/pattern/`)
  - Add in-page search with match highlighting and navigation (previous/next)
  - Fix SplitView default size to use explicit percentage units

### Patch Changes

- [#1289](https://github.com/LedgerHQ/device-sdk-ts/pull/1289) [`359abd7`](https://github.com/LedgerHQ/device-sdk-ts/commit/359abd78a427b93a470fa9ff56200dbc2e444111) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Devtools improvements: add status badges and collapsible components to inspector, move connect options into discovered device cards, pass session refresher options through connect flow, invert APDU response display order, and add files field to rozenite package.json.

- Updated dependencies [[`a73bc9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a73bc9f661377a0a5f9c4794dc9fe13b0102d0ca), [`359abd7`](https://github.com/LedgerHQ/device-sdk-ts/commit/359abd78a427b93a470fa9ff56200dbc2e444111), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit-devtools-core@1.1.0
  - @ledgerhq/device-management-kit@1.1.0
