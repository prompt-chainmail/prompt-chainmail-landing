import { decodeBase64Url, encodeBase64Url } from "@/lib/base64url";

export const SHARE_INPUT_PARAM = "input";

export function readSharedInput(params: URLSearchParams): string | null {
  const raw = params.get(SHARE_INPUT_PARAM);
  if (raw == null || raw === "") {
    return null;
  }
  return decodeBase64Url(raw);
}

export function writeSharedInput(
  params: URLSearchParams,
  text: string,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (text === "") {
    next.delete(SHARE_INPUT_PARAM);
  } else {
    next.set(SHARE_INPUT_PARAM, encodeBase64Url(text));
  }
  return next;
}
