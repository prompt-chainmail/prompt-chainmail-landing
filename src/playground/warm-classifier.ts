type ChainmailsLike = {
  basic: () => { protect: (input: string) => Promise<unknown> };
};

/** Same warmup the playground worker runs before the classifier is ready. */
export async function warmClassifier(chainmails: ChainmailsLike) {
  await chainmails.basic().protect("warm");
}
