import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder } from '@angular/forms';
import type { Observable } from 'rxjs';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  merge,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { CatalogService } from '@core/catalog/catalog.service';
import { PRESETS, type Preset } from '@core/catalog/presets';
import { I18n } from '@core/i18n/i18n.service';
import { Downloader } from '@core/http/download.service';
import { Messages } from '@core/messages/messages.service';
import type { HistoryEntry, ProjectChoices } from '@core/storage/history-entry.model';
import { ProjectHistory } from '@core/storage/project-history.service';
import { Clock } from '@core/time/clock';
import { ToastService } from '@shared/ui/toast/toast.service';
import type { ApiFailure, PreviewResponse, ProjectRequest, Violation } from '../domain/api.model';
import {
  bootLineOf,
  defaultJavaFor,
  keepAvailable,
  keepEnabledExtras,
  kitDependencies,
  toggleDependency,
} from '../domain/dependency-rules';
import {
  type PreviewRequest,
  modulesText,
  parseModules,
  sameRequest,
  toPreviewRequest,
  toRequest,
} from '../domain/project-request';
import { firstInvalidField, groupByField } from '../domain/violations';
import { ApiError } from './api-failure';
import { ProjectApi } from './project-api.service';

export type PreviewStatus = 'idle' | 'loading' | 'ready' | 'invalid' | 'error';

export interface PreviewState {
  readonly status: PreviewStatus;
  readonly result: PreviewResponse | null;
  readonly resultFor: ProjectRequest | null;
  readonly provisional: boolean;
  readonly violations: readonly Violation[];
  readonly failure: ApiFailure | null;
}

export interface GeneratedSummary {
  readonly filename: string;
  readonly bytes: number;
  readonly fileCount: number | null;
  readonly artifactId: string;
}

export interface FocusRequest {
  readonly field: string;
  readonly nonce: number;
}

export const PREVIEW_DEBOUNCE_MS = 400;

const INITIAL_PREVIEW: PreviewState = {
  status: 'idle',
  result: null,
  resultFor: null,
  provisional: false,
  violations: [],
  failure: null,
};

type Reducer = (previous: PreviewState) => PreviewState;

@Injectable()
export class ProjectBuilderStore {
  private readonly catalogService = inject(CatalogService);
  private readonly api = inject(ProjectApi);
  private readonly downloader = inject(Downloader);
  private readonly history = inject(ProjectHistory);
  private readonly clock = inject(Clock);
  private readonly toasts = inject(ToastService);
  private readonly messages = inject(Messages);
  private readonly i18n = inject(I18n);
  private readonly destroyRef = inject(DestroyRef);
  private readonly builder = inject(NonNullableFormBuilder);

  private readonly refresh = new Subject<void>();
  private readonly previewState = signal<PreviewState>(INITIAL_PREVIEW);
  private readonly submittedState = signal(false);
  private readonly generatingState = signal(false);
  private readonly generatedState = signal<GeneratedSummary | null>(null);
  private readonly generateFailureState = signal<ApiFailure | null>(null);
  private readonly serverViolationsState = signal<readonly Violation[]>([]);
  private readonly touchedState = signal<ReadonlySet<string>>(new Set());
  private readonly focusState = signal<FocusRequest | null>(null);
  private nonce = 0;

  readonly catalog = this.catalogService.catalog;

  readonly form = this.builder.group({
    artifactId: [''],
    groupId: [''],
    basePackage: [''],
    description: [''],
    bannerText: [''],
    architectureStyle: [''],
    modulesText: [''],
    bootVersion: [''],
    javaVersion: [''],
    kit: [''],
    dependencies: new FormControl<readonly string[]>([], { nonNullable: true }),
    extras: new FormControl<readonly string[]>([], { nonNullable: true }),
    fitnessFunctions: [true],
  });

  private readonly values = signal(this.form.getRawValue());

  readonly choices = computed<ProjectChoices>(() => {
    const value = this.values();

    return {
      artifactId: value.artifactId,
      groupId: value.groupId,
      basePackage: value.basePackage,
      description: value.description,
      architectureStyle: value.architectureStyle,
      modules: parseModules(value.modulesText),
      bootVersion: value.bootVersion,
      javaVersion: value.javaVersion,
      kit: value.kit,
      dependencies: value.dependencies,
      extras: value.extras,
      fitnessFunctions: value.fitnessFunctions,
      bannerText: value.bannerText,
    };
  });

  readonly style = computed(() =>
    this.catalog.architectureStyles.find((entry) => entry.id === this.choices().architectureStyle),
  );
  readonly bootLine = computed(() => bootLineOf(this.catalog, this.choices().bootVersion));
  readonly previewRequest = computed<PreviewRequest>(() =>
    toPreviewRequest(this.choices(), this.style(), {
      artifactId: this.i18n.t('builder.provisional.artifactId'),
      groupId: this.i18n.t('builder.provisional.groupId'),
      module: this.i18n.t('builder.provisional.module'),
    }),
  );

  readonly preview = this.previewState.asReadonly();
  readonly preparing = this.api.preparing;
  readonly generating = this.generatingState.asReadonly();
  readonly generated = this.generatedState.asReadonly();
  readonly generateFailure = this.generateFailureState.asReadonly();
  readonly focusRequest = this.focusState.asReadonly();
  readonly submitted = this.submittedState.asReadonly();

  readonly fieldErrors = computed<Readonly<Record<string, readonly string[]>>>(() => {
    const server = this.serverViolationsState();
    const source = server.length > 0 ? server : this.previewState().violations;
    const visible = this.submittedState() || server.length > 0;
    const touched = this.touchedState();
    const result: Record<string, readonly string[]> = {};

    for (const [field, violations] of Object.entries(groupByField(source))) {
      if (visible || touched.has(field)) {
        result[field] = violations.map((violation) =>
          this.messages.violation(violation.code, violation.params),
        );
      }
    }

    return result;
  });

  readonly invalidFieldCount = computed(() => Object.keys(this.fieldErrors()).length);

  constructor() {
    this.applyDefaults();

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.values.set(this.form.getRawValue());
      this.serverViolationsState.set([]);
      this.generatedState.set(null);
    });

    merge(
      toObservable(this.previewRequest).pipe(
        debounceTime(PREVIEW_DEBOUNCE_MS),
        distinctUntilChanged((first, second) => JSON.stringify(first) === JSON.stringify(second)),
      ),
      this.refresh.pipe(map(() => this.previewRequest())),
    )
      .pipe(
        switchMap((request) => this.runPreview(request)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((reducer) => {
        this.previewState.update(reducer);
      });
  }

  focusFirstError(): void {
    const field = firstInvalidField(
      Object.keys(this.fieldErrors()).map((name) => ({ code: '', field: name, params: {} })),
    );

    if (field !== null) {
      this.nonce += 1;
      this.focusState.set({ field, nonce: this.nonce });
    }
  }

  retryPreview(): void {
    this.refresh.next();
  }

  touch(field: string): void {
    this.touchedState.update((current) => new Set([...current, field]));
  }

  errorsFor(field: string): readonly string[] {
    return this.fieldErrors()[field] ?? [];
  }

  selectBoot(version: string): void {
    const line = bootLineOf(this.catalog, version);
    const options = this.catalog.boot.lines.find((entry) => entry.line === line)?.java ?? [];
    const current = this.form.controls.javaVersion.value;
    const java = options.some((option) => option.version === current)
      ? current
      : defaultJavaFor(this.catalog, line);
    const dependencies = keepAvailable(this.catalog, this.form.controls.dependencies.value, line);

    this.form.patchValue({
      bootVersion: version,
      javaVersion: java,
      dependencies,
      extras: keepEnabledExtras(this.catalog, this.form.controls.extras.value, dependencies),
    });
  }

  selectKit(kitId: string): void {
    const dependencies = keepAvailable(
      this.catalog,
      kitDependencies(this.catalog, kitId),
      this.bootLine(),
    );

    this.form.patchValue({
      kit: kitId,
      dependencies,
      extras: keepEnabledExtras(this.catalog, this.form.controls.extras.value, dependencies),
    });
  }

  setDependency(id: string, checked: boolean): void {
    const dependencies = toggleDependency(this.form.controls.dependencies.value, id, checked);

    this.form.patchValue({
      dependencies,
      extras: keepEnabledExtras(this.catalog, this.form.controls.extras.value, dependencies),
    });
  }

  setExtra(id: string, checked: boolean): void {
    this.form.patchValue({
      extras: toggleDependency(this.form.controls.extras.value, id, checked),
    });
  }

  applyPreset(preset: Preset): void {
    this.applyChoices({
      ...this.choices(),
      architectureStyle: preset.architectureStyle,
      kit: preset.kit,
      dependencies: preset.dependencies,
      extras: preset.extras,
      modules: [],
    });
  }

  applyChoices(choices: ProjectChoices): void {
    this.form.setValue({
      artifactId: choices.artifactId,
      groupId: choices.groupId,
      basePackage: choices.basePackage,
      description: choices.description,
      bannerText: choices.bannerText,
      architectureStyle: choices.architectureStyle,
      modulesText: modulesText(choices.modules),
      bootVersion: choices.bootVersion,
      javaVersion: choices.javaVersion,
      kit: choices.kit,
      dependencies: choices.dependencies,
      extras: choices.extras,
      fitnessFunctions: choices.fitnessFunctions,
    });
  }

  generate(): void {
    if (this.generatingState()) {
      return;
    }

    this.submittedState.set(true);
    this.generateFailureState.set(null);
    this.generatedState.set(null);
    this.generatingState.set(true);
    const choices = this.choices();
    const request = toRequest(choices);
    const fileCount = this.fileCountFor(request);

    this.api
      .generate(request)
      .pipe(
        finalize(() => {
          this.generatingState.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (zip) => {
          this.downloader.save(zip.blob, zip.filename);
          this.history.add(this.historyEntry(choices, fileCount));
          this.generatedState.set({
            filename: zip.filename,
            bytes: zip.blob.size,
            fileCount,
            artifactId: request.artifactId,
          });
          this.toasts.show(this.i18n.t('builder.generated', { filename: zip.filename }), 'success');
        },
        error: (error: unknown) => {
          this.onGenerateError(error);
        },
      });
  }

  private onGenerateError(error: unknown): void {
    const failure: ApiFailure = error instanceof ApiError ? error.failure : { kind: 'server' };

    if (failure.kind === 'validation') {
      this.serverViolationsState.set(failure.violations);
      const field = firstInvalidField(failure.violations);

      if (field !== null) {
        this.nonce += 1;
        this.focusState.set({ field, nonce: this.nonce });
      }

      return;
    }

    this.generateFailureState.set(failure);
  }

  private fileCountFor(request: ProjectRequest): number | null {
    const preview = this.previewState();

    if (preview.result === null || preview.provisional || preview.resultFor === null) {
      return null;
    }

    return sameRequest(preview.resultFor, request) ? preview.result.files.length : null;
  }

  private historyEntry(choices: ProjectChoices, fileCount: number | null): HistoryEntry {
    return {
      id: crypto.randomUUID(),
      createdAt: this.clock.now().toISOString(),
      fileCount,
      choices,
    };
  }

  private runPreview(request: PreviewRequest): Observable<Reducer> {
    return this.api.preview(request.request).pipe(
      map((result): Reducer => () => ({
        status: 'ready',
        result,
        resultFor: request.request,
        provisional: request.provisional,
        violations: [],
        failure: null,
      })),
      catchError((error: unknown) => {
        const failure: ApiFailure = error instanceof ApiError ? error.failure : { kind: 'server' };
        const reducer: Reducer = (previous) =>
          failure.kind === 'validation'
            ? { ...previous, status: 'invalid', violations: failure.violations, failure: null }
            : { ...previous, status: 'error', violations: [], failure };

        return of(reducer);
      }),
      startWith<Reducer>((previous) => ({ ...previous, status: 'loading' })),
    );
  }

  private applyDefaults(): void {
    const line = this.catalog.boot.lines[0];
    const style = this.catalog.architectureStyles[0];
    const preset = PRESETS[0];

    this.form.setValue({
      artifactId: '',
      groupId: '',
      basePackage: '',
      description: '',
      bannerText: '',
      architectureStyle: preset?.architectureStyle ?? style?.id ?? '',
      modulesText: '',
      bootVersion: line?.latestVersion ?? '',
      javaVersion: defaultJavaFor(this.catalog, line?.line ?? null),
      kit: preset?.kit ?? '',
      dependencies: preset?.dependencies ?? [],
      extras: preset?.extras ?? [],
      fitnessFunctions: true,
    });
    this.values.set(this.form.getRawValue());
  }
}
