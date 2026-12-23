import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/ui/icon/icon.component';

export interface TreeNode {
  readonly name: string;
  readonly description: string;
  readonly children: readonly TreeNode[];
  readonly files: number;
}

@Component({
  selector: 'aw-tree',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tree.component.html',
  styleUrl: './tree.component.css',
})
export class TreeComponent {
  readonly nodes = input.required<readonly TreeNode[]>();
  readonly label = input.required<string>();
  readonly root = input(true);
}
