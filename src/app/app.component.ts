import { Component, DestroyRef, EnvironmentInjector, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ButtonModule } from '@syncfusion/ej2-angular-buttons';
import { DropDownButtonModule } from '@syncfusion/ej2-angular-splitbuttons';
import type { MenuEventArgs } from '@syncfusion/ej2-splitbuttons';
import { setControlEnvironment } from '../browser/framework/controls';
import { BrowserIcon } from './browser-icon';
import { SamplePage } from './sample-page';
import { openAiSettings } from '../browser/components/ai-settings';
import { logoRects, markTheme, providerState, themeContent, themeItems } from '../browser/components/header-model';
import { ONLINE_DEMO, onConnectionChange, refreshConnection } from '../browser/sdk/model-mode';
import { resolveRoute } from '../browser/navigation';
import { readRoute, routeHash, startRouter } from '../browser/router';
import { samples } from '../browser/samples';
import { setTheme, type ThemeChoice } from '../browser/theme';

@Component({
  selector: 'app-root',
  imports: [BrowserIcon, ButtonModule, DropDownButtonModule, SamplePage],
  host: { style: 'display: contents', '(document:keydown.escape)': 'dismissDrawer()' },
  templateUrl: './app.component.html'
})
export class AppComponent {
  readonly samples = samples;
  readonly footerNote = ONLINE_DEMO
    ? 'Samples are for demonstration purposes. AI-generated output may be inaccurate. Prompts are sent to a shared demo AI service, with a daily usage limit for each visitor.'
    : 'Samples are for demonstration purposes. AI-generated output may be inaccurate. Prompts are sent to your connected AI provider and may incur provider charges.';
  readonly logoRects = logoRects;
  readonly themeItems = themeItems;
  readonly themeMarkup = themeContent();
  readonly markTheme = markTheme;
  readonly provider = signal(providerState());
  readonly drawer = signal(false);
  readonly route = signal(readRoute());
  readonly routes = computed(() => {
    const route = resolveRoute(this.route());
    return route ? [route] : [];
  });
  readonly routeHash = routeHash;
  private readonly switcher = viewChild<ElementRef<HTMLButtonElement>>('switcher');

  constructor() {
    const destroy = inject(DestroyRef);
    setControlEnvironment(inject(EnvironmentInjector));
    destroy.onDestroy(startRouter((route) => {
      this.drawer.set(false);
      this.route.set(route);
    }));
    destroy.onDestroy(onConnectionChange(() => this.provider.set(providerState())));
    void refreshConnection();
  }

  changeTheme({ item }: MenuEventArgs): void {
    if (item.id) setTheme(item.id as ThemeChoice);
  }

  openProvider(): void { void openAiSettings(); }

  dismissDrawer(): void {
    if (!this.drawer()) return;
    this.drawer.set(false);
    this.switcher()?.nativeElement.focus();
  }
}
