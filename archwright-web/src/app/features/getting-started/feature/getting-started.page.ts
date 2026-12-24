import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CodeBlockComponent } from '@shared/ui/code-block/code-block.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { RichTextComponent } from '@shared/ui/rich-text/rich-text.component';

@Component({
  selector: 'aw-getting-started-page',
  imports: [
    AlertComponent,
    ButtonComponent,
    CodeBlockComponent,
    PageHeaderComponent,
    RichTextComponent,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './getting-started.page.html',
  styleUrl: './getting-started.page.css',
})
export class GettingStartedPage {}
