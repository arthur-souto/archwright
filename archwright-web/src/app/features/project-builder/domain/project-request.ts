import type { ProjectChoices } from '@core/storage/history-entry.model';
import type { ArchitectureStyle } from '@core/catalog/catalog.model';
import type { ProjectRequest } from './api.model';

export interface ProvisionalNames {
  readonly artifactId: string;
  readonly groupId: string;
  readonly module: string;
}

export interface PreviewRequest {
  readonly request: ProjectRequest;
  readonly provisional: boolean;
}

export function parseModules(text: string): readonly string[] {
  return text
    .split(',')
    .map((module) => module.trim())
    .filter((module) => module !== '');
}

export function modulesText(modules: readonly string[]): string {
  return modules.join(', ');
}

export function toRequest(choices: ProjectChoices): ProjectRequest {
  return {
    artifactId: choices.artifactId.trim(),
    groupId: choices.groupId.trim(),
    basePackage: choices.basePackage.trim(),
    description: choices.description.trim(),
    architectureStyle: choices.architectureStyle,
    modules: choices.modules.map((module) => module.trim()).filter((module) => module !== ''),
    bootVersion: choices.bootVersion,
    javaVersion: choices.javaVersion,
    kit: choices.kit,
    dependencies: choices.dependencies,
    extras: choices.extras,
    fitnessFunctions: choices.fitnessFunctions,
    bannerText: choices.bannerText.trim(),
  };
}

export function toPreviewRequest(
  choices: ProjectChoices,
  style: ArchitectureStyle | undefined,
  names: ProvisionalNames,
): PreviewRequest {
  const request = toRequest(choices);
  const needsModules = style?.modulesRequired === true && request.modules.length === 0;
  const provisional = request.artifactId === '' || request.groupId === '' || needsModules;

  return {
    provisional,
    request: {
      ...request,
      artifactId: request.artifactId === '' ? names.artifactId : request.artifactId,
      groupId: request.groupId === '' ? names.groupId : request.groupId,
      modules: needsModules ? [names.module] : request.modules,
    },
  };
}

export function sameRequest(first: ProjectRequest, second: ProjectRequest): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
