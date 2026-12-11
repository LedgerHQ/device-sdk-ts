/**
 * https://ledgerhq.atlassian.net/wiki/spaces/TA/pages/7762903070
 */
export enum Permissions {
  ACCESS_SECRET = 1,
  DERIVE_CHILDREN = 1 << 1,
  ISSUE_BLOCKS = 1 << 2,
}
