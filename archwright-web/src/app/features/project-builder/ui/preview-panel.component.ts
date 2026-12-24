import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CatalogText } from '@core/catalog/catalog-text.service';
import { I18n } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { Messages } from '@core/messages/messages.service';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CodeBlockComponent } from '@shared/ui/code-block/code-block.component';
import { fileIcon, fileKind } from '../domain/file-kind';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { type TabItem, TabsComponent } from '@shared/ui/tabs/tabs.component';
import { TreeComponent } from '@shared/ui/tree/tree.component';
import type { PreviewState } from '../data-access/project-builder.store';
import { failureText } from '../domain/failure-text';
import { buildPackageTree } from '../domain/package-tree';

@Component({
  selector: 'aw-preview-panel',
  imports: [
    AlertComponent,
    ButtonComponent,
    CodeBlockComponent,
    IconComponent,
    SkeletonComponent,
    TabsComponent,
    TranslatePipe,
    TreeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preview-panel.component.html',
  styleUrl: './preview-panel.component.css',
})
export class PreviewPanelComponent {
  protected readonly messages = inject(Messages);
  protected readonly text = inject(CatalogText);
  private readonly i18n = inject(I18n);

  readonly state = input.required<PreviewState>();
  readonly preparing = input(false);
  readonly retry = output();

  protected readonly selectedTab = signal('estrutura');

  protected readonly result = computed(() => this.state().result);
  protected readonly tree = computed(() => {
    const request = this.state().resultFor;

    return buildPackageTree(this.result()?.files ?? [], (packagePath, original) =>
      request === null
        ? original
        : this.text.packageDescription(
            request.architectureStyle,
            request.artifactId,
            packagePath,
            original,
          ),
    );
  });
  protected readonly loading = computed(() => this.state().status === 'loading');
  protected readonly failureText = computed(() => failureText(this.state().failure, this.i18n));
  protected readonly warningTexts = computed(() =>
    (this.result()?.warnings ?? []).map((warning) => ({
      code: warning.code,
      text: this.messages.warning(warning.code, warning.params),
    })),
  );
  protected readonly fileIcon = fileIcon;
  protected readonly fileKind = fileKind;
  protected readonly totalLines = computed(() =>
    (this.result()?.files ?? []).reduce((sum, file) => sum + file.lines, 0),
  );
  protected readonly tabs = computed<readonly TabItem[]>(() => {
    const result = this.result();

    return [
      { id: 'estrutura', label: this.i18n.t('preview.tab.structure') },
      { id: 'arquivos', label: this.i18n.t('preview.tab.files'), badge: result?.files.length ?? 0 },
      {
        id: 'dependencias',
        label: this.i18n.t('preview.tab.dependencies'),
        badge: result?.dependencies.length ?? 0,
      },
      {
        id: 'regras',
        label: this.i18n.t('preview.tab.rules'),
        badge: result?.fitnessRules.length ?? 0,
      },
      {
        id: 'avisos',
        label: this.i18n.t('preview.tab.warnings'),
        badge: (result?.warnings.length ?? 0) > 0 ? result?.warnings.length : undefined,
        attention: true,
      },
      { id: 'banner', label: this.i18n.t('preview.tab.banner') },
    ];
  });
}
