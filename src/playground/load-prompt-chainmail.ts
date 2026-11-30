import { warmClassifier } from "./warm-classifier";

export const PROMPT_CHAINMAIL_PACKAGE = "@prompt-chainmail/prompt-chainmail";
export const PROMPT_CHAINMAIL_VERSION = "0.8.3";

/** Loads the installed package and warms its shared classifier session. */
export async function loadPromptChainmail() {
  const mod = await import("@prompt-chainmail/prompt-chainmail");
  if (!mod.PromptChainmail || !mod.Rivets || !mod.Chainmails) {
    throw new Error(
      `${PROMPT_CHAINMAIL_PACKAGE} did not export PromptChainmail, Rivets, and Chainmails`,
    );
  }
  await warmClassifier(mod.Chainmails);
  return mod;
}
