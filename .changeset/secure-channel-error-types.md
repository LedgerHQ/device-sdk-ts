---
"@ledgerhq/device-management-kit": minor
---

Give each SecureChannelError cause its own SecureChannelErrorType, and export the enum.

Potentially breaking: the values of `SecureChannelError.errorType` change from numbers to strings. Code that compares `errorType` with a number, for example `error.errorType === 1`, stops matching. Compare with the exported enum instead: `error.errorType === SecureChannelErrorType.DeviceLocked`.
