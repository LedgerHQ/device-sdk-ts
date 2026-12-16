// Lints a snippet as a file of a package that uses the base config, a
// signer kit (signerKit()) or a transport (transport()).
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";

import config, { signerKit, transport } from "../index.js";

const eslintWith = (blocks) =>
  new ESLint({
    overrideConfigFile: true,
    overrideConfig: [...config, ...blocks, tseslint.configs.disableTypeChecked],
  });

const lintWith = async (blocks, code, filePath) => {
  const [result] = await eslintWith(blocks).lintText(code, { filePath });
  // A snippet that doesn't parse reports no rule, so "accepts" would pass.
  const fatal = result.messages.find((message) => message.fatal);
  if (fatal) throw new Error(`${filePath}: ${fatal.message}`);
  return result.messages;
};

export const lintBase = (code, filePath = "src/a.ts") =>
  lintWith([], code, filePath);

// `extraBlocks` come after the preset, as in a package's eslint.config.mjs.
export const lintKit = (code, filePath = "src/a.ts", extraBlocks = []) =>
  lintWith([...signerKit(), ...extraBlocks], code, filePath);

export const lintTransport = (code, filePath = "src/a.ts") =>
  lintWith(transport(), code, filePath);

export const isIgnoredByBase = (filePath) =>
  eslintWith([]).isPathIgnored(filePath);

export const ruleIds = (messages) => messages.map((message) => message.ruleId);

export const importOf = (source) =>
  `import { X } from "${source}";\nexport { X };\n`;

export const typeImportOf = (source) =>
  `import type { X } from "${source}";\nexport type Y = X;\n`;
