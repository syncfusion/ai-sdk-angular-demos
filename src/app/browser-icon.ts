import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { icon, type IconName } from '../browser/components/icons';

@Component({
  selector: 'span[browserIcon]',
  host: { class: 'ui-icon', 'aria-hidden': 'true', '[innerHTML]': 'markup()' },
  template: ''
})
export class BrowserIcon {
  readonly browserIcon = input.required<IconName>();
  readonly size = input(18);
  private readonly sanitizer = inject(DomSanitizer);
  readonly markup = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(icon(this.browserIcon(), this.size()).innerHTML));
}
