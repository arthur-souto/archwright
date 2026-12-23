export interface ArchitectureStyle {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly modulesLabel: string;
  readonly modulesRequired: boolean;
}

export interface JavaOption {
  readonly version: string;
  readonly lts: boolean;
  readonly aboveTested: boolean;
  readonly isDefault: boolean;
}

export interface BootLine {
  readonly line: string;
  readonly latestVersion: string;
  readonly freeSupportEnd: string;
  readonly java: readonly JavaOption[];
}

export interface BootVersion {
  readonly version: string;
  readonly line: string;
}

export interface Kit {
  readonly id: string;
  readonly label: string;
  readonly dependencies: readonly string[];
}

export interface Dependency {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly group: string;
  readonly implies: readonly string[];
  readonly lines: readonly string[];
}

export interface Extra {
  readonly id: string;
  readonly label: string;
  readonly requires: readonly string[];
}

export interface FitnessRule {
  readonly id: string;
  readonly testClass: string;
  readonly description: string;
}

export interface StyleFitnessRules {
  readonly base: readonly FitnessRule[];
  readonly byDependency: Readonly<Record<string, readonly FitnessRule[]>>;
}

export interface Catalog {
  readonly architectureStyles: readonly ArchitectureStyle[];
  readonly boot: {
    readonly versions: readonly BootVersion[];
    readonly lines: readonly BootLine[];
  };
  readonly kits: readonly Kit[];
  readonly dependencies: readonly Dependency[];
  readonly extras: readonly Extra[];
  readonly fitnessRules: Readonly<Record<string, StyleFitnessRules>>;
}

export type SupportStatus = 'supported' | 'ended';

export function newestBootLine(catalog: Catalog): BootLine | null {
  return catalog.boot.lines[0] ?? null;
}

export function supportStatus(line: BootLine, todayIso: string): SupportStatus {
  return todayIso > line.freeSupportEnd ? 'ended' : 'supported';
}

export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-');

  return `${day ?? ''}/${month ?? ''}/${year ?? ''}`;
}
