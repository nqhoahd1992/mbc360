import { createHash } from 'node:crypto';
import type { ProjectData } from '@mbc360/shared/types';
import { canonicalJson } from '@mbc360/shared/utils/gateSnapshot';
import { getRegisterConfig } from '@mbc360/shared/config/registers';
import { registerClosureContent, registerRowCells, registerRowSignContent } from '@mbc360/shared/utils/registerClosureContent';
import { closureMembers, registerClosureGateIds } from '@mbc360/shared/utils/registerClosures';

// The hashes a signature is bound to. They live in ONE file because two places must agree on them
// exactly: the signing endpoints (which hash what the signer was shown) and the project mapper (which
// recomputes the hash on every read to tell whether a signature has gone stale). A copy in each would
// drift, and a drift reads as every signature in the system being stale, or none of them.
const sha256 = (value: unknown): string => createHash('sha256').update(canonicalJson(value)).digest('hex');

// A closing signature on a whole register.
// A closure is signed FOR A GATE (SW-36), so the hash is over that gate's settled columns only.
export function registerContentHashOf(project: ProjectData, registerKey: string, gateId?: string): string | undefined {
  const content = registerClosureContent(project, registerKey, gateId);
  return content ? sha256(content) : undefined;
}

// Does the content a closing signature stood on still stand? Equal hash, or — SW-72 — for a free-form register closed at an EARLIER gate with a later
// closure still to come, the same content with rows added after it: the signature attested to the rows that existed then, and those cannot be removed or
// changed in its columns, so rows appended since are a later gate's work and not a change to what was signed. The row count at signing is not stored, so
// the prefixes of the current rows are tried (a register has tens of rows, not thousands).
export function registerContentStillStands(project: ProjectData, registerKey: string, gateId: string, storedHash: string): boolean {
  const current = registerContentHashOf(project, registerKey, gateId);
  if (current === storedHash) return true;
  const config = getRegisterConfig(registerKey);
  if (!config || config.mode !== 'register' || !config.rowsOpenToLaterGates || closureMembers(registerKey).length > 0) return false;
  const gates = registerClosureGateIds(config);
  if (gates.length < 2 || gates[gates.length - 1] === gateId) return false;
  const rows = project.registers[registerKey] ?? [];
  for (let keep = rows.length - 1; keep >= 0; keep -= 1) {
    const trimmed = { ...project, registers: { ...project.registers, [registerKey]: rows.slice(0, keep) } } as ProjectData;
    if (registerContentHashOf(trimmed, registerKey, gateId) === storedHash) return true;
  }
  return false;
}

// A signature cell on one row. The position and the column are part of what is signed, not only the cells.
export function rowSignatureHash(rowIndex: number, column: string, content: object): string {
  return sha256({ rowIndex, column, ...content });
}

export function registerRowContentHashOf(
  project: ProjectData,
  registerKey: string,
  rowIndex: number,
  column: string,
): string | undefined {
  const content = registerRowSignContent(project, registerKey, rowIndex, column);
  return content ? rowSignatureHash(rowIndex, column, content) : undefined;
}

// The same hash for a row that is about to be written (not yet in the project).
export function rowHashFromCells(
  registerKey: string,
  rowIndex: number,
  column: string,
  source: Record<string, unknown>,
): string | undefined {
  const content = registerRowCells(registerKey, source, column);
  return content ? rowSignatureHash(rowIndex, column, content) : undefined;
}
