import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertComponent } from '@shared/ui/alert/alert.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { CodeBlockComponent } from '@shared/ui/code-block/code-block.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';

@Component({
  selector: 'aw-getting-started-page',
  imports: [AlertComponent, ButtonComponent, CodeBlockComponent, PageHeaderComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './getting-started.page.html',
  styleUrl: './getting-started.page.css',
})
export class GettingStartedPage {}
