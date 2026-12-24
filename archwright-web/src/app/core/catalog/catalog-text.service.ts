import { Injectable, inject } from '@angular/core';
import { I18n } from '@core/i18n/i18n.service';
import { EN_DEPENDENCIES, EN_EXTRAS, EN_GROUPS, EN_KITS, EN_RULES, EN_STYLES } from './catalog.en';
import { CatalogService } from './catalog.service';
import type { FitnessRule } from './catalog.model';
import { englishPackageDescription } from './package-description';

@Injectable({ providedIn: 'root' })
export class CatalogText {
  private readonly i18n = inject(I18n);
  private readonly catalog = inject(CatalogService).catalog;

  styleLabel(id: string): string {
    return this.english()
      ? (EN_STYLES[id]?.label ?? this.style(id)?.label ?? id)
      : (this.style(id)?.label ?? id);
  }

  styleDescription(id: string): string {
    return this.english()
      ? (EN_STYLES[id]?.description ?? this.style(id)?.description ?? '')
      : (this.style(id)?.description ?? '');
  }

  modulesLabel(id: string): string {
    return this.english()
      ? (EN_STYLES[id]?.modulesLabel ?? this.style(id)?.modulesLabel ?? '')
      : (this.style(id)?.modulesLabel ?? '');
  }

  kitLabel(id: string): string {
    const kit = this.catalog.kits.find((entry) => entry.id === id);

    return this.english() ? (EN_KITS[id] ?? kit?.label ?? id) : (kit?.label ?? id);
  }

  dependencyLabel(id: string): string {
    const dependency = this.catalog.dependencies.find((entry) => entry.id === id);

    return this.english()
      ? (EN_DEPENDENCIES[id]?.label ?? dependency?.label ?? id)
      : (dependency?.label ?? id);
  }

  dependencyDescription(id: string): string {
    const dependency = this.catalog.dependencies.find((entry) => entry.id === id);

    return this.english()
      ? (EN_DEPENDENCIES[id]?.description ?? dependency?.description ?? '')
      : (dependency?.description ?? '');
  }

  groupLabel(group: string): string {
    return this.english() ? (EN_GROUPS[group] ?? group) : group;
  }

  extraLabel(id: string): string {
    const extra = this.catalog.extras.find((entry) => entry.id === id);

    return this.english() ? (EN_EXTRAS[id] ?? extra?.label ?? id) : (extra?.label ?? id);
  }

  ruleDescription(rule: FitnessRule): string {
    return this.english() ? (EN_RULES[rule.id] ?? rule.description) : rule.description;
  }

  packageDescription(
    styleId: string,
    artifactId: string,
    packagePath: string,
    original: string,
  ): string {
    return this.english()
      ? (englishPackageDescription(styleId, artifactId, packagePath) ?? original)
      : original;
  }

  private english(): boolean {
    return this.i18n.locale() === 'en';
  }

  private style(id: string): (typeof this.catalog.architectureStyles)[number] | undefined {
    return this.catalog.architectureStyles.find((entry) => entry.id === id);
  }
}
