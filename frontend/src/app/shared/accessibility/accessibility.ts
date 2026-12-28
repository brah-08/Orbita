import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { ReaderService } from '../../core/services/reader.service';
import { ReadingSpeed, SettingsService, TextSize } from '../../core/services/settings.service';
import { VlibrasService } from '../../core/services/vlibras.service';
import { DialogDirective } from '../dialog.directive';
import { Icon } from '../icon/icon';

/** Botão do topo e painel com as opções de acessibilidade. */
@Component({
  selector: 'app-accessibility',
  imports: [Icon, DialogDirective],
  host: { 'data-nao-ler': '' },
  template: `
    <button class="open" type="button" title="Acessibilidade" aria-label="Acessibilidade" aria-haspopup="dialog" (click)="show()"><app-icon name="accessibility" [size]="24" /></button>
    <dialog [appOpen]="open()" (closed)="open.set(false)" aria-labelledby="acc">
      <div class="in">
        <div class="top"><h2 id="acc">Acessibilidade</h2><button class="x" type="button" aria-label="Fechar" (click)="open.set(false)"><app-icon name="x" /></button></div>

        <fieldset>
          <legend>Tamanho da letra</legend>
          <div class="seg">@for (s of sizes; track s.id) { <label [class]="s.id"><input type="radio" name="size" [checked]="settings.textSize() === s.id" (change)="settings.textSize.set(s.id)" />{{ s.label }}</label> }</div>
        </fieldset>

        <section>
          <h3>Leitura em voz alta</h3>
          <p>Usa a voz do seu navegador ou aparelho.</p>
          <div class="row">
            <button class="btn btn-main" type="button" (click)="listen()"><app-icon name="volume-2" />Ouvir esta página</button>
          </div>
          @if (reader.problem()) { <p class="bad" role="alert">{{ reader.problem() }}</p> }
          @if (reader.voices().length) {
            <label class="voice" for="voz"><b>Voz</b>
              <select id="voz" (change)="settings.voice.set($any($event.target).value)">
                @for (v of reader.voices(); track v.name) { <option [value]="v.name" [selected]="v === reader.voice()">{{ v.name }}{{ v.localService ? '' : ' (pela internet)' }}</option> }
              </select>
            </label>
            @if (reader.voice()?.localService === false) { <p>Esta voz envia o texto da página pela internet para a empresa do navegador.</p> }
          }
          <fieldset>
            <legend>Velocidade</legend>
            <div class="seg">@for (s of speeds; track s.id) { <label><input type="radio" name="speed" [checked]="settings.readingSpeed() === s.id" (change)="settings.readingSpeed.set(s.id)" />{{ s.label }}</label> }</div>
          </fieldset>
          <label class="opt"><input type="checkbox" name="autoRead" [checked]="settings.autoRead()" (change)="settings.autoRead.set(!settings.autoRead())" /><span><b>Ler cada página ao abrir</b>A leitura começa sozinha quando você muda de tela.</span></label>
        </section>

        <section>
          <h3>Libras</h3>
          <label class="opt"><input type="checkbox" name="vlibras" [checked]="settings.vlibras()" [disabled]="vlibras.state() === 'carregando'" (change)="libras($event)" /><span><b>VLibras</b>
            @if (vlibras.state() === 'carregando') { Carregando o tradutor… } @else { Tradutor de Libras do governo federal. Clique em um texto para ver a tradução. Em botões, o primeiro clique traduz, e um aviso ao lado permite usar o botão. O texto clicado é enviado ao VLibras. }
            @if (vlibras.state() === 'ligado') { Ao desligar, a página recarrega. }</span></label>
          @if (vlibras.problem()) { <p class="bad" role="alert">{{ vlibras.problem() }}</p> }
        </section>

        <section>
          <h3>Tela e POIA</h3>
          <label class="opt"><input type="checkbox" name="light" [checked]="settings.theme() === 'light'" (change)="settings.toggleTheme()" /><span><b>Tema claro</b>Melhor para lugares com muita luz.</span></label>
          <label class="opt"><input type="checkbox" name="calm" [checked]="settings.reduceMotion()" (change)="settings.reduceMotion.set(!settings.reduceMotion())" /><span><b>Menos movimento</b>Desliga as animações.</span></label>
          <label class="opt"><input type="checkbox" name="comments" [checked]="settings.poiaComments()" (change)="settings.poiaComments.set(!settings.poiaComments())" /><span><b>Comentários da POIA no fim do dia</b>Desligue para fazer menos chamadas à IA.</span></label>
        </section>
      </div>
    </dialog>`,
  styles: `
    .open { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--accent-text); } .open:hover { border-color: var(--accent); }
    .in { padding: 1.5rem 1.75rem 1.75rem; text-align: left; } .top { display: flex; justify-content: space-between; align-items: center; } .x { display: grid; place-items: center; width: 44px; height: 44px; margin-right: -0.6rem; border-radius: 10px; } .x:hover { background: var(--surface-2); }
    section, .in > fieldset { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--line); } fieldset { border: 0; margin: 0; padding: 0; min-width: 0; } h3, .in > fieldset legend { font: 650 1.0625rem/1.3 var(--body); } .in > fieldset legend { float: left; width: 100%; } legend { padding: 0; font-weight: 600; } .in > fieldset .seg { clear: both; }
    p { color: var(--text-2); font-size: 0.9375rem; margin-top: 0.25rem; } p.bad { color: var(--bad); } .row { margin: 0.75rem 0; }
    .seg { display: flex; flex-wrap: wrap; gap: 0.5rem; padding-top: 0.5rem; } .seg label { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; gap: 0.5rem; min-height: 48px; padding: 0.4rem 0.8rem; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; } .seg label:has(:checked) { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
    .grande { font-size: 1.15em; } .maior { font-size: 1.3em; }
    input { width: 22px; height: 22px; margin: 0; accent-color: var(--accent); flex: none; }
    .voice { display: grid; gap: 0.35rem; margin: 0.75rem 0; } select { width: 100%; min-height: 48px; padding: 0 0.7rem; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--text); font: inherit; }
    section fieldset { margin-top: 0.75rem; } .opt { display: flex; gap: 0.9rem; padding: 0.8rem 0 0.2rem; cursor: pointer; } .opt span { color: var(--text-2); font-size: 0.9375rem; } .opt b { display: block; color: var(--text); font-size: 1rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Accessibility {
  protected readonly settings = inject(SettingsService);
  protected readonly reader = inject(ReaderService);
  protected readonly vlibras = inject(VlibrasService);
  protected readonly open = signal(false);
  protected readonly sizes: { id: TextSize; label: string }[] = [{ id: 'normal', label: 'Normal' }, { id: 'grande', label: 'Grande' }, { id: 'maior', label: 'Muito grande' }];
  protected readonly speeds: { id: ReadingSpeed; label: string }[] = [{ id: 'devagar', label: 'Devagar' }, { id: 'normal', label: 'Normal' }, { id: 'rapida', label: 'Rápida' }];

  constructor() {
    // Com o painel aberto, a janela do VLibras ficaria bloqueada atrás dele.
    effect(() => {
      if (this.vlibras.state() === 'ligado') this.open.set(false);
    });
  }

  protected show(): void {
    this.reader.stop();
    this.open.set(true);
  }

  protected listen(): void {
    if (!this.reader.voices().length) return void this.reader.read(); // mostra o motivo aqui mesmo
    this.open.set(false);
    setTimeout(() => void this.reader.read(), 150);
  }

  protected libras(e: Event): void {
    if ((e.target as HTMLInputElement).checked) this.vlibras.turnOn();
    else void this.vlibras.turnOff();
  }
}
