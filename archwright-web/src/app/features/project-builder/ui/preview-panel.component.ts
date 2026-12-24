import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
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
    TreeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preview-panel.component.html',
  styleUrl: './preview-panel.component.css',
})
export class PreviewPanelComponent {
  private readonly messages = inject(Messages);

  readonly state = input.required<PreviewState>();
  readonly preparing = input(false);
  readonly retry = output();

  protected readonly selectedTab = signal('estrutura');

  protected readonly result = computed(() => this.state().result);
  protected readonly tree = computed(() => buildPackageTree(this.result()?.files ?? []));
  protected readonly loading = computed(() => this.state().status === 'loading');
  protected readonly failureText = computed(() => failureText(this.state().failure));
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
      { id: 'estrutura', label: 'Estrutura' },
      { id: 'arquivos', label: 'Arquivos', badge: result?.files.length ?? 0 },
      { id: 'dependencias', label: 'Dependências', badge: result?.dependencies.length ?? 0 },
      { id: 'regras', label: 'Regras', badge: result?.fitnessRules.length ?? 0 },
      {
        id: 'avisos',
        label: 'Avisos',
        badge: (result?.warnings.length ?? 0) > 0 ? result?.warnings.length : undefined,
        attention: true,
      },
      { id: 'banner', label: 'Banner' },
    ];
  });
}
