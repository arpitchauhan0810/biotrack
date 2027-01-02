/**
 * Pure, offline-capable bioinformatics & wet-lab calculator utilities.
 * Zero network calls, zero external dependencies.
 */

const COMPLEMENT: Record<string, string> = {
  A: "T",
  T: "A",
  G: "C",
  C: "G",
  N: "N",
  R: "Y",
  Y: "R",
  S: "S",
  W: "W",
  K: "M",
  M: "K",
};

const CODON_TABLE: Record<string, string> = {
  TTT: "F", TTC: "F", TTA: "L", TTG: "L",
  CTT: "L", CTC: "L", CTA: "L", CTG: "L",
  ATT: "I", ATC: "I", ATA: "I", ATG: "M",
  GTT: "V", GTC: "V", GTA: "V", GTG: "V",
  TCT: "S", TCC: "S", TCA: "S", TCG: "S",
  CCT: "P", CCC: "P", CCA: "P", CCG: "P",
  ACT: "T", ACC: "T", ACA: "T", ACG: "T",
  GCT: "A", GCC: "A", GCA: "A", GCG: "A",
  TAT: "Y", TAC: "Y", TAA: "*", TAG: "*",
  CAT: "H", CAC: "H", CAA: "Q", CAG: "Q",
  AAT: "N", AAC: "N", AAA: "K", AAG: "K",
  GAT: "D", GAC: "D", GAA: "E", GAG: "E",
  TGT: "C", TGC: "C", TGA: "*", TGG: "W",
  CGT: "R", CGC: "R", CGA: "R", CGG: "R",
  AGT: "S", AGC: "S", AGA: "R", AGG: "R",
  GGT: "G", GGC: "G", GGA: "G", GGG: "G",
};

export interface DnaAnalysis {
  header: string;
  cleanSequence: string;
  length: number;
  counts: { A: number; T: number; G: number; C: number; other: number };
  gcPercent: number;
  atPercent: number;
  complement: string;
  reverseComplement: string;
  rna: string;
  tmCelsius: number | null;
  mwKda: number;
  invalidChars: number;
}

export interface OrfResult {
  frame: "+1" | "+2" | "+3" | "-1" | "-2" | "-3";
  startPos: number; // 1-indexed on that strand
  endPos: number;
  ntLength: number;
  aaLength: number;
  protein: string;
}

export function cleanFasta(raw: string): { header: string; seq: string; invalidChars: number } {
  const lines = raw.trim().split(/\r?\n/);
  let header = "Input Sequence";
  const bodyLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith(">")) {
      header = trimmed.slice(1).trim() || header;
      continue;
    }
    bodyLines.push(trimmed);
  }
  const joined = bodyLines.join("").toUpperCase().replace(/\s+/g, "").replace(/U/g, "T");
  const valid = joined.replace(/[^ATGCNRYSWKM]/g, "");
  return { header, seq: valid, invalidChars: joined.length - valid.length };
}

export function reverseComplement(seq: string): string {
  let out = "";
  for (let i = seq.length - 1; i >= 0; i--) {
    out += COMPLEMENT[seq[i]] || "N";
  }
  return out;
}

export function complement(seq: string): string {
  let out = "";
  for (let i = 0; i < seq.length; i++) {
    out += COMPLEMENT[seq[i]] || "N";
  }
  return out;
}

export function analyzeDna(raw: string): DnaAnalysis {
  const { header, seq, invalidChars } = cleanFasta(raw);
  const counts = { A: 0, T: 0, G: 0, C: 0, other: 0 };
  for (const ch of seq) {
    if (ch === "A" || ch === "T" || ch === "G" || ch === "C") counts[ch] += 1;
    else counts.other += 1;
  }
  const len = seq.length;
  const gc = counts.G + counts.C;
  const at = counts.A + counts.T;
  const gcPercent = len ? Number(((gc / len) * 100).toFixed(2)) : 0;
  const atPercent = len ? Number(((at / len) * 100).toFixed(2)) : 0;

  // Primer / oligo melting temperature approximation (Wallace <14 nt, basic GC% rule >=14 nt)
  let tmCelsius: number | null = null;
  if (len > 0 && len < 14) {
    tmCelsius = Number((2 * at + 4 * gc).toFixed(1));
  } else if (len >= 14) {
    tmCelsius = Number((64.9 + (41 * (gc - 16.4)) / len).toFixed(1));
  }

  // Approximate dsDNA molecular weight (avg ~650 Da per bp) in kDa
  const mwKda = Number(((len * 650) / 1000).toFixed(2));

  return {
    header,
    cleanSequence: seq,
    length: len,
    counts,
    gcPercent,
    atPercent,
    complement: complement(seq),
    reverseComplement: reverseComplement(seq),
    rna: seq.replace(/T/g, "U"),
    tmCelsius,
    mwKda,
    invalidChars,
  };
}

export function translateFrame(seq: string, offset: 0 | 1 | 2 = 0): string {
  let aa = "";
  for (let i = offset; i + 2 < seq.length; i += 3) {
    const codon = seq.slice(i, i + 3);
    aa += CODON_TABLE[codon] || "X";
  }
  return aa;
}

export function findOrfs(rawSeq: string, minAaLength = 20): OrfResult[] {
  const { seq } = cleanFasta(rawSeq);
  if (seq.length < 9) return [];
  const rev = reverseComplement(seq);
  const strands: Array<{ prefix: "+" | "-"; s: string }> = [
    { prefix: "+", s: seq },
    { prefix: "-", s: rev },
  ];
  const results: OrfResult[] = [];
  const stops = new Set(["TAA", "TAG", "TGA"]);

  for (const strand of strands) {
    for (let f = 0; f < 3; f++) {
      let startIdx: number | null = null;
      for (let i = f; i + 2 < strand.s.length; i += 3) {
        const codon = strand.s.slice(i, i + 3);
        if (startIdx === null && codon === "ATG") {
          startIdx = i;
        } else if (startIdx !== null && stops.has(codon)) {
          const ntLen = i + 3 - startIdx;
          const aaLen = Math.floor(ntLen / 3) - 1;
          if (aaLen >= minAaLength) {
            const protein = translateFrame(strand.s.slice(startIdx, i + 3), 0).replace(/\*$/, "");
            results.push({
              frame: `${strand.prefix}${f + 1}` as OrfResult["frame"],
              startPos: startIdx + 1,
              endPos: i + 3,
              ntLength: ntLen,
              aaLength: aaLen,
              protein,
            });
          }
          startIdx = null;
        }
      }
    }
  }
  return results.sort((a, b) => b.aaLength - a.aaLength);
}

/** Mass (g) = Molarity (mol/L) × Volume (L) × Molecular Weight (g/mol) */
export function computeMolarityMassGrams(molarityM: number, volumeL: number, mwGPerMol: number): number | null {
  if (![molarityM, volumeL, mwGPerMol].every((v) => Number.isFinite(v) && v >= 0)) return null;
  return molarityM * volumeL * mwGPerMol;
}

/** C1 * V1 = C2 * V2 -> returns V1 in the same unit as V2 */
export function computeDilutionV1(c1: number, c2: number, v2: number): number | null {
  if (![c1, c2, v2].every((v) => Number.isFinite(v) && v > 0)) return null;
  return (c2 * v2) / c1;
}

export interface SerialDilutionStep {
  tube: number;
  label: string;
  transferVolumeUl: number;
  diluentVolumeUl: number;
  cumulativeFactor: number;
}

export function computeSerialDilution(factor: number, steps: number, finalVolumeUl: number): SerialDilutionStep[] {
  if (factor <= 1 || steps < 1 || finalVolumeUl <= 0) return [];
  const safeSteps = Math.min(12, Math.floor(steps));
  const transfer = finalVolumeUl / factor;
  const diluent = finalVolumeUl - transfer;
  return Array.from({ length: safeSteps }, (_, i) => ({
    tube: i + 1,
    label: `1:${Math.round(factor ** (i + 1))}`,
    transferVolumeUl: Number(transfer.toFixed(2)),
    diluentVolumeUl: Number(diluent.toFixed(2)),
    cumulativeFactor: factor ** (i + 1),
  }));
}

export interface QpcrResult {
  deltaCtControl: number;
  deltaCtTreated: number;
  deltaDeltaCt: number;
  foldChange: number;
}

export function computeQpcrDdct({
  controlGoi,
  controlRef,
  treatedGoi,
  treatedRef,
}: {
  controlGoi: number;
  controlRef: number;
  treatedGoi: number;
  treatedRef: number;
}): QpcrResult | null {
  if (![controlGoi, controlRef, treatedGoi, treatedRef].every((n) => Number.isFinite(n) && n > 0)) return null;
  const dCtCtrl = controlGoi - controlRef;
  const dCtTrt = treatedGoi - treatedRef;
  const ddCt = dCtTrt - dCtCtrl;
  const fold = 2 ** -ddCt;
  return {
    deltaCtControl: Number(dCtCtrl.toFixed(3)),
    deltaCtTreated: Number(dCtTrt.toFixed(3)),
    deltaDeltaCt: Number(ddCt.toFixed(3)),
    foldChange: Number(fold.toFixed(3)),
  };
}
