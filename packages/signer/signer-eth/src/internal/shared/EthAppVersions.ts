/**
 * Minimum Ethereum app version that supports gated signing (PROXY_INFO + GATED_SIGNING).
 * Older app versions do not recognize these contexts and signing fails if they are sent.
 */
export const MIN_ETH_APP_VERSION_FOR_GATED_SIGNING = "1.22.0";

/**
 * Minimum Ethereum app version that supports ERC-7730 maps looked up by the device
 * (MAP_REF values in field descriptors and PROVIDE MAP ENTRY).
 * 1.25.0 made the SOURCE tag of MAP_ENTRY and MAP_REF mandatory: 1.23.0 and 1.24.0 refuse
 * descriptors carrying it, and 1.25.0 refuses the ones without it.
 */
export const MIN_ETH_APP_VERSION_FOR_MAPS = "1.25.0";

/**
 * Version threshold for generic parser (ERC-7730) support. The app must be strictly newer
 * than this version (withMinVersionExclusive), i.e. 1.15.0 or above.
 */
export const MIN_ETH_APP_VERSION_FOR_GENERIC_PARSER = "1.14.0";

/**
 * Version threshold for Web3 checks support on transaction signing. The app must be strictly
 * newer than this version (withMinVersionExclusive), i.e. 1.16.0 or above.
 */
export const MIN_ETH_APP_VERSION_FOR_WEB3_CHECKS = "1.15.0";

/**
 * Minimum Ethereum app version where the EIP-712 amount-join filters carry the descriptor's
 * join identifier instead of the device asset slot returned by PROVIDE_ERC20_TOKEN_INFORMATION.
 */
export const MIN_ETH_APP_VERSION_FOR_EIP712_JOIN_ID = "1.23.0";

/**
 * Minimum Ethereum app version that supports the EIP-712 V2 protocol (EIP712_SCHEMA +
 * EIP712_VALUES + a bare SIGN). The app configuration carries no capability flag for it,
 * so the version is the only signal available.
 */
export const MIN_ETH_APP_VERSION_FOR_EIP712_V2 = "1.24.0";
