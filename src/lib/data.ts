import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface DocSet { docId: string; family: string; platform: string; version: string; models: string[]; operations: number }
export interface OperationRef { method: string; path: string; operationId: string; summary: string }
export interface DiffSummary { file: string; from: string; to: string; added: number; removed: number; deprecated: number; changed: number }
export interface Diff {
  from: string; to: string; added: OperationRef[]; deprecated: OperationRef[];
  removed: (OperationRef & { wasDeprecated: boolean; movedTo?: string })[];
  changed: (OperationRef & { added: string[]; removed: string[]; changed: { field: string; before: string; after: string }[] })[];
}
export interface Defects {
  docId: string; operations: number; hiddenVariants: number; wildcardJson: number; missingPathParams: unknown[];
  duplicateEnums: number; nonStandardSchemas: number; brokenPatterns: number; invalidComponentNames: number; danglingRefs: string[]; versionLabel: string;
}
export interface ChangelogAudit {
  source: string; readOn: string; docId: string; from: string; to: string; totals: Record<string, number>;
  unlistedRemoved: Diff["removed"]; unlistedAdded: OperationRef[]; unlistedChanged: Omit<OperationRef, "summary">[];
}
export interface Finding { kind: "type_mismatch" | "undeclared_field" | "missing_required" | "enum_mismatch"; path: string; expected: string; actual: string }
export interface Runtime {
  controllerVersion: string; specVersion: string; summary: Record<string, number>;
  operations: { operationId: string; method: string; path: string; status: string; errorCode?: number; findings: Finding[] }[];
  writes?: WriteCheck[];
}
export interface WriteStep {
  action: "create" | "read" | "update" | "verify" | "delete" | "confirm-deleted";
  operationId: string; method: string; path: string; ok: boolean; errorCode?: number; detail?: string; findings: Finding[];
}
export interface WriteCheck { name: string; outcome: "passed" | "failed"; steps: WriteStep[] }

export const load = <T>(name: string): T => JSON.parse(readFileSync(join(process.cwd(), "public/data", name), "utf8")) as T;

const FAMILY: Record<string, string> = { software: "Software", oc_series: "Hardware (OC)", cbc_standard: "Cloud (CBC)", fusion_network: "Fusion", fusion: "Fusion" };
const PLATFORM: Record<string, string> = { os: "OS", guard: "Guard", network: "" };

export const familyName = (set: Pick<DocSet, "family" | "platform">) =>
  [FAMILY[set.family] ?? set.family, set.family.startsWith("fusion") ? PLATFORM[set.platform] || "Network" : ""].filter(Boolean).join(" ");
export const docName = (set: DocSet) => `${familyName(set)} ${set.version}`;
export const slug = (docId: string) => docId.replace(/^doc_/, "").replace(/[^\w.-]/g, "_");
export const number = new Intl.NumberFormat("en");
