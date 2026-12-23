import type { MessageParams } from '@core/messages/messages.model';

export interface ProjectRequest {
  readonly artifactId: string;
  readonly groupId: string;
  readonly basePackage: string;
  readonly description: string;
  readonly architectureStyle: string;
  readonly modules: readonly string[];
  readonly bootVersion: string;
  readonly javaVersion: string;
  readonly kit: string;
  readonly dependencies: readonly string[];
  readonly extras: readonly string[];
  readonly fitnessFunctions: boolean;
  readonly bannerText: string;
}

export interface Violation {
  readonly code: string;
  readonly field: string;
  readonly params: MessageParams;
}

export interface ApiWarning {
  readonly code: string;
  readonly params: MessageParams;
}

export interface PreviewFile {
  readonly path: string;
  readonly lines: number;
  readonly description: string;
}

export interface PreviewDependency {
  readonly id: string;
  readonly groupId: string;
  readonly artifactId: string;
  readonly version: string | null;
  readonly scope: string;
}

export interface PreviewRule {
  readonly id: string;
  readonly testClass: string;
  readonly description: string;
}

export interface PreviewResponse {
  readonly files: readonly PreviewFile[];
  readonly dependencies: readonly PreviewDependency[];
  readonly fitnessRules: readonly PreviewRule[];
  readonly warnings: readonly ApiWarning[];
  readonly banner: string;
  readonly bannerHiddenByJsonLogs: boolean;
}

export type ApiFailure =
  | { readonly kind: 'validation'; readonly violations: readonly Violation[] }
  | { readonly kind: 'invalid-json' }
  | { readonly kind: 'too-large' }
  | { readonly kind: 'busy'; readonly retryAfterSeconds: number }
  | { readonly kind: 'starting' }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'server' }
  | { readonly kind: 'network' };

export interface GeneratedZip {
  readonly blob: Blob;
  readonly filename: string;
}
