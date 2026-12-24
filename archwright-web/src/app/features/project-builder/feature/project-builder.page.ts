import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PRESETS } from '@core/catalog/presets';
import { LayoutService } from '@core/layout/layout.service';
import { Messages } from '@core/messages/messages.service';
import { SafeStorage } from '@core/storage/safe-storage.service';
import { ProjectHistory } from '@core/storage/project-history.service';
import { Clock } from '@core/time/clock';
import { supportStatus } from '@core/catalog/catalog.model';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { FieldComponent } from '@shared/ui/field/field.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { PanelComponent } from '@shared/ui/panel/panel.component';
import { type TabItem, TabsComponent } from '@shared/ui/tabs/tabs.component';
import { ProjectBuilderStore } from '../data-access/project-builder.store';
import { failureText } from '../domain/failure-text';
import {
  extraEnabled,
  groupDependencies,
  impliedLabels,
  isAvailable,
  javaOptionsFor,
  missingRequirement,
  rulesFor,
} from '../domain/dependency-rules';
import {
  type FillMode,
  WIZARD_STEPS,
  parseFillMode,
  stepIndexOfField,
  stepsWithErrors,
} from '../domain/wizard-steps';
import { FillModeNavComponent } from '../ui/fill-mode-nav.component';
import { GenerateBarComponent } from '../ui/generate-bar.component';
import { PreviewPanelComponent } from '../ui/preview-panel.component';

const MODE_KEY = 'aw.builder.mode';

const VIEW_TABS: readonly TabItem[] = [
  { id: 'formulario', label: 'Formulário' },
  { id: 'previa', label: 'Prévia' },
];

@Component({
  selector: 'aw-project-builder-page',
  imports: [
    ButtonComponent,
    FieldComponent,
    FillModeNavComponent,
    GenerateBarComponent,
    IconComponent,
    PageHeaderComponent,
    PanelComponent,
    PreviewPanelComponent,
    ReactiveFormsModule,
    TabsComponent,
  ],
  providers: [ProjectBuilderStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-builder.page.html',
  styleUrl: './project-builder.page.css',
})
export class ProjectBuilderPage {
  protected readonly store = inject(ProjectBuilderStore);
  protected readonly layout = inject(LayoutService);
  private readonly messages = inject(Messages);
  private readonly history = inject(ProjectHistory);
  private readonly clock = inject(Clock);
  private readonly storage = inject(SafeStorage);

  readonly modelo = input<string>();
  readonly reutilizar = input<string>();

  protected readonly steps = WIZARD_STEPS;
  protected readonly mode = signal<FillMode>(parseFillMode(this.storage.read(MODE_KEY)));
  protected readonly step = signal(0);
  protected readonly stepsWithErrors = computed(() =>
    stepsWithErrors(Object.keys(this.store.fieldErrors())),
  );
  protected readonly viewTabs = VIEW_TABS;
  protected readonly view = signal('formulario');
  protected readonly formFields = this.store.form.controls;

  protected readonly bootOptions = computed(() => {
    const today = this.clock.todayIso();
    const lines = new Map(this.store.catalog.boot.lines.map((line) => [line.line, line]));

    return this.store.catalog.boot.versions.map((entry) => {
      const line = lines.get(entry.line);
      const ended = line !== undefined && supportStatus(line, today) === 'ended';

      return {
        value: entry.version,
        label: ended
          ? `${entry.version} (${this.messages.text('versions.legacy')})`
          : entry.version,
      };
    });
  });

  protected readonly javaOptions = computed(() =>
    javaOptionsFor(this.store.catalog, this.store.bootLine()).map((option) => {
      const tags = [
        option.lts ? this.messages.text('versions.java.lts') : null,
        option.isDefault ? this.messages.text('versions.java.default') : null,
        option.aboveTested ? this.messages.text('versions.java.untested') : null,
      ].filter((tag) => tag !== null);

      return {
        value: option.version,
        label: tags.length > 0 ? `${option.version} (${tags.join(', ')})` : option.version,
      };
    }),
  );

  protected readonly dependencyGroups = computed(() =>
    groupDependencies(this.store.catalog.dependencies),
  );
  protected readonly rules = computed(() =>
    rulesFor(
      this.store.catalog,
      this.store.choices().architectureStyle,
      this.store.choices().dependencies,
    ),
  );
  protected readonly pageDescription = computed(() =>
    this.layout.mobile()
      ? 'Escolha o estilo, as versões e as dependências. A aba Prévia mostra o resultado e muda enquanto você preenche.'
      : 'Escolha o estilo, as versões e as dependências. A prévia abaixo do formulário muda enquanto você preenche.',
  );
  protected readonly rulesLabel = computed(() => {
    const total = this.rules().length;

    return total === 1 ? 'Ver a regra' : `Ver as ${String(total)} regras`;
  });
  protected readonly selectedStyle = computed(() => this.store.style());
  protected readonly generateFailureText = computed(() =>
    failureText(this.store.generateFailure()),
  );
  protected readonly visibleErrorCount = computed(() =>
    this.store.submitted() ? this.store.invalidFieldCount() : 0,
  );

  constructor() {
    effect(() => {
      const presetId = this.modelo();
      const historyId = this.reutilizar();

      untracked(() => {
        const entry = this.history.entries().find((item) => item.id === historyId);
        const preset = PRESETS.find((item) => item.id === presetId);

        if (entry) {
          this.store.applyChoices(entry.choices);
        } else if (preset) {
          this.store.applyPreset(preset);
        }
      });
    });

    effect(() => {
      const request = this.store.focusRequest();

      if (request === null) {
        return;
      }

      untracked(() => {
        this.view.set('formulario');
        this.step.set(stepIndexOfField(request.field));
        setTimeout(() => {
          document.getElementById(`field-${request.field}`)?.focus();
        }, 0);
      });
    });
  }

  protected stepVisible(index: number): boolean {
    return this.mode() === 'completo' || this.step() === index;
  }

  protected setMode(mode: FillMode): void {
    this.mode.set(mode);
    this.storage.write(MODE_KEY, mode);
  }

  protected goToStep(index: number): void {
    this.step.set(Math.min(Math.max(index, 0), WIZARD_STEPS.length - 1));
  }

  protected nextStep(): void {
    this.goToStep(this.step() + 1);
  }

  protected previousStep(): void {
    this.goToStep(this.step() - 1);
  }

  protected t(key: string, params: Record<string, unknown> = {}): string {
    return this.messages.text(key, params);
  }

  protected isAvailable = (id: string): boolean => {
    const dependency = this.store.catalog.dependencies.find((entry) => entry.id === id);

    return dependency === undefined || isAvailable(dependency, this.store.bootLine());
  };

  protected implied(id: string): string {
    const dependency = this.store.catalog.dependencies.find((entry) => entry.id === id);

    return dependency === undefined ? '' : impliedLabels(this.store.catalog, dependency);
  }

  protected extraDisabled(id: string): boolean {
    const extra = this.store.catalog.extras.find((entry) => entry.id === id);

    return extra !== undefined && !extraEnabled(extra, this.store.choices().dependencies);
  }

  protected extraReason(id: string): string {
    const extra = this.store.catalog.extras.find((entry) => entry.id === id);

    return extra === undefined
      ? ''
      : `Exige ${missingRequirement(this.store.catalog, extra, this.store.choices().dependencies)}.`;
  }

  protected kitMarks(ids: readonly string[]): string {
    return ids
      .map((id) => this.store.catalog.dependencies.find((entry) => entry.id === id)?.label ?? id)
      .join(', ');
  }

  protected has(list: readonly string[], id: string): boolean {
    return list.includes(id);
  }

  protected ruleHelp(id: string): string {
    return this.messages.has(`rule.${id}.help`) ? this.messages.text(`rule.${id}.help`) : '';
  }

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
