import { AfterViewInit, Component, DestroyRef, ElementRef, OnChanges, computed, inject, input, signal, viewChild, viewChildren } from '@angular/core';
import { ButtonModule } from '@syncfusion/ej2-angular-buttons';
import { TabModule } from '@syncfusion/ej2-angular-navigations';
import type { SelectEventArgs } from '@syncfusion/ej2-navigations';
import { openAiSettings } from '../browser/components/ai-settings';
import { mountSample, type SampleSession } from '../browser/components/sample-session';
import { labelFor, panelId, tabsFor, type SampleRoute } from '../browser/navigation';
import { TABS, writeRoute, type SampleTab } from '../browser/router';
import { getConnection, isConnectionChecked, isProxyReachable, ONLINE_DEMO, onConnectionChange } from '../browser/sdk/model-mode';
import { BrowserIcon } from './browser-icon';

@Component({
  selector: 'section[samplePage]',
  imports: [TabModule, ButtonModule, BrowserIcon],
  host: { class: 'sample-page', '[attr.data-sample]': 'route().sample.id' },
  template: `
    <header class="sample-page__header">
      <div class="sample-page__title-row"><h1 class="sample-page__title">{{ route().sample.title }}</h1></div>
      <p class="sample-page__description">{{ route().sample.description }}</p>
      <div class="sample-page__toolbar">
        <div #sidebar style="display: contents"></div>
        <ejs-tab [attr.aria-label]="route().sample.title + ' views'" [items]="items()"
          [selectedItem]="tabs().indexOf(active())" headerPlacement="Top" [animation]="animation"
          cssClass="sample-tabs" (selected)="select($event)" />
        <button #optionsButton class="sample-options-btn" type="button" aria-haspopup="dialog"
          [attr.aria-expanded]="overlayOpen()" (click)="setOverlay(!overlayOpen())">
          <span browserIcon="settings" [size]="18"></span>Settings<span browserIcon="expand_more" [size]="16"></span>
        </button>
        <div #overlay class="sample-options-overlay" role="dialog" aria-label="Settings" [hidden]="!overlayOpen()">
          <h2 class="sample-options-overlay__title">Settings</h2>
        </div>
      </div>
    </header>
    <div class="sample-connect" role="status" [hidden]="!notice().shown">
      <span class="sample-connect__text">{{ notice().text }}</span>
      <button ejs-button type="button" cssClass="e-primary e-small" content="Connect AI provider"
        [hidden]="!notice().reachable" (click)="connect()"></button>
    </div>
    @for (tab of allTabs; track tab) {
      <div #panel [id]="id(tab)" [class]="classes[tab]" [hidden]="tab !== active()"
        role="tabpanel" [attr.aria-label]="label(tab)"></div>
    }
  `
})
export class SamplePage implements AfterViewInit, OnChanges {
  readonly route = input.required<SampleRoute>();
  readonly allTabs = TABS;
  readonly classes: Record<SampleTab, string> = {
    app: 'sample-page__panel sample-page__panel--app',
    demo: 'sample-page__content',
    code: 'sample-page__panel',
    api: 'sample-page__panel',
    options: 'sample-page__panel sample-page__panel--padded',
    timeline: 'sample-page__panel sample-page__panel--padded'
  };
  readonly animation = { previous: { effect: 'None' as const }, next: { effect: 'None' as const } };
  readonly tabs = computed(() => tabsFor(this.route().sample));
  readonly items = computed(() => this.tabs().map((tab) => ({
    header: { text: this.label(tab) }, content: '', cssClass: tab === 'options' ? 'sample-tab--options' : ''
  })));
  // On desktop the Settings route opens the overlay on top of the tab already showing.
  readonly active = computed(() => {
    const tab = this.route().tab;
    if (!this.tabs().includes(tab)) return 'demo';
    return tab === 'options' && this.desktop.matches ? this.lastTab() : tab;
  });
  readonly overlayOpen = signal(false);
  readonly notice = signal(this.paintNotice());
  private readonly lastTab = signal<SampleTab>('demo');
  private readonly desktop = window.matchMedia('(min-width: 901px)');
  private readonly panels = viewChildren<ElementRef<HTMLElement>>('panel');
  private readonly sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');
  private readonly overlay = viewChild.required<ElementRef<HTMLElement>>('overlay');
  private readonly optionsButton = viewChild.required<ElementRef<HTMLButtonElement>>('optionsButton');
  private readonly destroyRef = inject(DestroyRef);
  private session?: SampleSession;
  private currentSub = '';

  constructor() {
    this.destroyRef.onDestroy(onConnectionChange(() => this.notice.set(this.paintNotice())));
    const place = (): void => this.placeOptions();
    this.desktop.addEventListener('change', place);
    this.destroyRef.onDestroy(() => this.desktop.removeEventListener('change', place));
    const onOutside = (event: Event): void => {
      const target = event.target;
      // A dropdown list inside the form opens its list in a popup attached to the page body; that is not an outside click.
      if (!this.overlayOpen() || !(target instanceof Element)) return;
      if (this.overlay().nativeElement.contains(target) || this.optionsButton().nativeElement.contains(target) || target.closest('.e-popup, .e-dialog')) return;
      this.setOverlay(false);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || !this.overlayOpen()) return;
      this.setOverlay(false);
      this.optionsButton().nativeElement.focus();
    };
    document.addEventListener('pointerdown', onOutside, true);
    const onApplied = (): void => {
      this.setOverlay(false);
      this.optionsButton().nativeElement.focus();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('sample-options-applied', onApplied);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('sample-options-applied', onApplied);
    });
  }

  label(tab: SampleTab): string { return labelFor(this.route().sample, tab); }
  id(tab: SampleTab): string { return panelId(this.route().sample, tab); }
  connect(): void { void openAiSettings(); }

  setOverlay(open: boolean): void { this.overlayOpen.set(open); }

  select(event: SelectEventArgs): void {
    if (!event.isInteracted) return;
    const next = this.tabs()[event.selectedIndex ?? 0];
    if (next !== this.route().tab) writeRoute(this.route().sample.id, next, next === 'demo' ? this.currentSub : '');
  }

  ngAfterViewInit(): void {
    this.destroyRef.onDestroy(() => this.session?.destroy());
    queueMicrotask(() => {
      if (this.destroyRef.destroyed) return;
      const panels = Object.fromEntries(this.panels().map((panel, index) =>
        [TABS[index], panel.nativeElement])) as Record<SampleTab, HTMLElement>;
      this.session = mountSample(this.route().sample, panels, this.sidebar().nativeElement);
      this.placeOptions();
      this.ngOnChanges();
    });
  }

  ngOnChanges(): void {
    const route = this.route();
    if (!(route.tab === 'options' && this.desktop.matches) && this.tabs().includes(route.tab)) this.lastTab.set(route.tab);
    this.setOverlay(route.tab === 'options' && this.desktop.matches);
    if (route.tab === 'demo') this.currentSub = route.sub;
    this.session?.show(this.active(), route.sub);
  }

  private placeOptions(): void {
    if (!this.session) return;
    const content = this.session.optionsElement;
    const target = this.desktop.matches ? this.overlay().nativeElement : this.panels()[TABS.indexOf('options')].nativeElement;
    target.append(content);
    if (!this.desktop.matches) this.setOverlay(false);
    else if (this.route().tab === 'options') writeRoute(this.route().sample.id, 'demo', this.currentSub);
  }

  private paintNotice() {
    const reachable = isProxyReachable();
    return {
      shown: isConnectionChecked() && !getConnection().connected,
      reachable,
      text: reachable
        ? 'Connect an AI provider to run this sample.'
        : ONLINE_DEMO
        ? 'The AI demo service is not reachable right now. Please try again in a moment.'
        : 'The AI proxy is not reachable. Start the sample with npm start, or with node server.mjs from the release folder, instead of opening the HTML file directly.'
    };
  }
}
