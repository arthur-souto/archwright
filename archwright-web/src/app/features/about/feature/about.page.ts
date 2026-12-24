import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { PanelComponent } from '@shared/ui/panel/panel.component';
import { RichTextComponent } from '@shared/ui/rich-text/rich-text.component';

@Component({
  selector: 'aw-about-page',
  imports: [
    IconComponent,
    PageHeaderComponent,
    PanelComponent,
    RichTextComponent,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about.page.html',
  styleUrl: './about.page.css',
})
export class AboutPage {}
