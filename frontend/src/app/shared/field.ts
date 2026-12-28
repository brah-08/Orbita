import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon } from './icon/icon';

/** Campo de texto com rótulo, ajuda, erro e, nas senhas, o botão de mostrar. */
@Component({
  selector: 'app-field',
  imports: [FormsModule, Icon],
  template: `
    <label [for]="name()">{{ label() }}</label>
    <div class="wrap">
      <input [id]="name()" [name]="name()" [type]="type() === 'password' && shown() ? 'text' : type()" [attr.autocomplete]="autocomplete()" [attr.maxlength]="max()" autocapitalize="none" [attr.spellcheck]="false"
        [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }" [class.pad]="type() === 'password'" [attr.aria-invalid]="!!error()" [attr.aria-describedby]="described()" />
      @if (type() === 'password') {
        <button type="button" [attr.aria-label]="shown() ? 'Ocultar senha' : 'Mostrar senha'" [title]="shown() ? 'Ocultar senha' : 'Mostrar senha'" [attr.aria-pressed]="shown()" (click)="shown.set(!shown())"><app-icon [name]="shown() ? 'eye-off' : 'eye'" /></button>
      }
    </div>
    @if (error()) { <p class="err" [id]="name() + '-e'">{{ error() }}</p> } @else if (hint()) { <p class="hint" [id]="name() + '-h'">{{ hint() }}</p> }`,
  styles: `
    :host { display: block; } label { display: block; font-weight: 600; margin-bottom: 0.4rem; } .wrap { position: relative; }
    input { width: 100%; min-height: 50px; padding: 0 0.9rem; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--text); } input.pad { padding-right: 54px; }
    input:hover { border-color: var(--accent); } input[aria-invalid='true'] { border-color: var(--bad); }
    button { position: absolute; right: 3px; top: 3px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 8px; color: var(--text-2); } button:hover { color: var(--text); }
    p { font-size: 0.875rem; margin-top: 0.35rem; } .hint { color: var(--text-2); } .err { color: var(--bad); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Field {
  readonly name = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input<'text' | 'email' | 'password'>('text');
  readonly autocomplete = input('off');
  readonly max = input(128);
  readonly hint = input('');
  readonly error = input<string | undefined>('');
  readonly value = model('');
  protected readonly shown = signal(false);
  protected readonly described = computed(() => (this.error() ? this.name() + '-e' : this.hint() ? this.name() + '-h' : null));
}
