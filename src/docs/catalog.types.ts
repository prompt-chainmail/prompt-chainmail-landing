export type RivetGroup = "content" | "injection" | "classifier" | "control";

export type RivetParam = {
  name: string;
  type: string;
  default?: string | number | boolean | null;
};

export type RivetExample = {
  id: string;
  title: string;
  input: string;
  params?: Record<string, string | number | boolean | null>;
};

export type RivetEntry = {
  id: string;
  group: RivetGroup;
  name_ts: string;
  name_rs: string;
  summary: string;
  live: boolean;
  blocks: boolean;
  params: RivetParam[];
  flags: string[];
  examples: RivetExample[];
};

export type ModelMeta = {
  version: string;
  sha256: string;
  href: string;
};

export type RivetCatalog = {
  package: string;
  jsr: string;
  version: string;
  model: ModelMeta;
  rivets: RivetEntry[];
};

export type RivetOverlay = {
  group: RivetGroup;
  live?: boolean;
  flags?: string[];
  summary?: string;
  examples: RivetExample[];
};
