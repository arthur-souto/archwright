import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { ApiState } from '@core/http/api-status.service';
import { BadgeComponent, type Tone } from '@shared/ui/badge/badge.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { IconComponent } from '@shared/ui/icon/icon.component';

interface StatusView {
  readonly label: string;
  readonly tone: Tone;
  readonly text: string;
}

const VIEWS: Record<ApiState, StatusView> = {
  checking: {
    label: 'Verificando',
    tone: 'neutral',
    text: 'Conferindo se o gerador responde.',
  },
  starting: {
    label: 'Preparando o gerador...',
    tone: 'warning',
    text: 'O servidor do plano grátis está acordando e pode levar cerca de um minuto.',
  },
  online: {
    label: 'Conectada',
    tone: 'success',
    text: 'O gerador está pronto para pré-visualizar e gerar projetos.',
  },
  offline: {
    label: 'Indisponível',
    tone: 'danger',
    text: 'Não foi possível falar com a API. Tente de novo em instantes.',
  },
};

@Component({
  selector: 'aw-api-status-card',
  imports: [BadgeComponent, ButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-status-card.component.html',
  styleUrl: './api-status-card.component.css',
})
export class ApiStatusCardComponent {
  readonly state = input.required<ApiState>();
  readonly recheck = output();

  protected readonly view = computed(() => VIEWS[this.state()]);
  protected readonly busy = computed(
    () => this.state() === 'checking' || this.state() === 'starting',
  );
}
