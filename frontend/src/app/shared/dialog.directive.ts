import { Directive, ElementRef, effect, inject, input, output, untracked } from '@angular/core';
import { ReaderService } from '../core/services/reader.service';
import { VlibrasService } from '../core/services/vlibras.service';

/**
 * Abre um <dialog> nativo de forma declarativa: foco preso e tecla Esc já vêm do navegador.
 * Com o VLibras ligado, abre sem bloquear o resto da página, para a janela dele continuar funcionando.
 */
@Directive({
  selector: 'dialog[appOpen]',
  host: { class: 'sheet', '(close)': 'ended()', '(toggle)': 'toggled($event)', '(click)': 'backdrop($event)', '(document:keydown.escape)': 'escape()' },
})
export class DialogDirective {
  readonly appOpen = input.required<boolean>();
  readonly closed = output<void>();
  private readonly el = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private readonly vlibras = inject(VlibrasService);
  private readonly reader = inject(ReaderService);

  constructor() {
    effect(() => {
      const open = this.appOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
  }

  private show(): void {
    if (this.el.open || this.floating()) return;
    if (this.vlibras.state() === 'ligado') {
      this.el.popover = 'manual';
      this.el.tabIndex = -1;
      this.el.showPopover();
      this.el.focus();
      this.el.scrollTop = 0;
    } else {
      this.el.popover = null;
      this.el.showModal();
    }
    this.reader.opened();
  }

  private hide(): void {
    if (this.floating()) this.el.hidePopover();
    else if (this.el.open) this.el.close();
  }

  private floating(): boolean {
    return this.el.popover !== null && this.el.matches(':popover-open');
  }

  protected toggled(e: Event): void {
    if (e.target === this.el && this.el.popover !== null && (e as ToggleEvent).newState === 'closed') this.ended();
  }

  protected ended(): void {
    this.reader.stop();
    this.closed.emit();
  }

  protected escape(): void {
    if (this.floating()) this.el.hidePopover();
  }

  protected backdrop(e: MouseEvent): void {
    if (e.target === this.el && this.el.open) this.el.close();
  }
}
