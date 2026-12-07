import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import { ContactsManagerBuilder } from "@ledgerhq/device-contacts-kit";

const optionalChainId = (chainId: string) =>
  chainId.trim() === "" ? undefined : BigInt(chainId.trim());

// The Ethereum app holds the contacts, as in the desktop sample.
export const contacts: SignerKit = {
  title: "Contacts",
  build: ({ dmk, sessionId }) => {
    const manager = new ContactsManagerBuilder({
      dmk,
      sessionId,
      appName: "Ethereum",
    }).build();
    return [
      method({
        title: "Register external address",
        description:
          "Register an address in a new contact group, or in an existing one when its group handle and name proof are given",
        initialValues: {
          contactName: "Alice",
          scope: "Main",
          identifier: "0x1234567890123456789012345678901234567890",
          blockchainFamily: "ethereum",
          chainId: "1",
          groupHandle: "",
          hmacProof: "",
          skipOpenApp: false,
        },
        run: ({
          contactName,
          scope,
          identifier,
          blockchainFamily,
          chainId,
          groupHandle,
          hmacProof,
          skipOpenApp,
        }) =>
          manager.registerExternalAddress({
            contactName,
            scope,
            identifier: hexToBytes(identifier, "The identifier"),
            blockchainFamily,
            chainId: optionalChainId(chainId),
            existingContactGroup: groupHandle
              ? {
                  groupHandle: hexToBytes(groupHandle, "The group handle"),
                  hmacProof: hexToBytes(hmacProof, "The name proof"),
                }
              : undefined,
            skipOpenApp,
          }),
      }),
      method({
        title: "Rename contact",
        description: "Rename a contact group",
        initialValues: {
          previousContactName: "Alice",
          newContactName: "Bob",
          groupHandle: "",
          hmacProof: "",
        },
        run: ({
          previousContactName,
          newContactName,
          groupHandle,
          hmacProof,
        }) =>
          manager.renameContact({
            previousContactName,
            newContactName,
            groupHandle: hexToBytes(groupHandle, "The group handle"),
            hmacProof: hexToBytes(hmacProof, "The name proof"),
          }),
      }),
      method({
        title: "Edit external address identifier",
        description: "Replace the address of a contact entry",
        initialValues: {
          contactName: "Alice",
          scope: "Main",
          previousIdentifier: "0x1234567890123456789012345678901234567890",
          newIdentifier: "0x0987654321098765432109876543210987654321",
          blockchainFamily: "ethereum",
          chainId: "1",
          groupHandle: "",
          hmacProof: "",
          hmacRest: "",
          skipOpenApp: false,
        },
        run: ({
          contactName,
          scope,
          previousIdentifier,
          newIdentifier,
          blockchainFamily,
          chainId,
          groupHandle,
          hmacProof,
          hmacRest,
          skipOpenApp,
        }) =>
          manager.editExternalAddressIdentifier({
            contactName,
            scope,
            previousIdentifier: hexToBytes(
              previousIdentifier,
              "The previous identifier",
            ),
            newIdentifier: hexToBytes(newIdentifier, "The new identifier"),
            blockchainFamily,
            chainId: optionalChainId(chainId),
            groupHandle: hexToBytes(groupHandle, "The group handle"),
            hmacProof: hexToBytes(hmacProof, "The name proof"),
            hmacRest: hexToBytes(hmacRest, "The address proof"),
            skipOpenApp,
          }),
      }),
      method({
        title: "Edit external address scope",
        description: "Replace the scope of a contact entry",
        initialValues: {
          contactName: "Alice",
          previousScope: "Main",
          newScope: "Savings",
          identifier: "0x1234567890123456789012345678901234567890",
          blockchainFamily: "ethereum",
          chainId: "1",
          groupHandle: "",
          hmacProof: "",
          hmacRest: "",
          skipOpenApp: false,
        },
        run: ({
          contactName,
          previousScope,
          newScope,
          identifier,
          blockchainFamily,
          chainId,
          groupHandle,
          hmacProof,
          hmacRest,
          skipOpenApp,
        }) =>
          manager.editExternalAddressScope({
            contactName,
            previousScope,
            newScope,
            identifier: hexToBytes(identifier, "The identifier"),
            blockchainFamily,
            chainId: optionalChainId(chainId),
            groupHandle: hexToBytes(groupHandle, "The group handle"),
            hmacProof: hexToBytes(hmacProof, "The name proof"),
            hmacRest: hexToBytes(hmacRest, "The address proof"),
            skipOpenApp,
          }),
      }),
    ];
  },
};
