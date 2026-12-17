import { EnvironmentInjector, createComponent, type Type } from '@angular/core';
import { initializeCSPTemplate } from '@syncfusion/ej2-base';
import { BarSeries, Category, DataLabel, Tooltip } from '@syncfusion/ej2-charts';
import { AIAssistViewComponent } from '@syncfusion/ej2-angular-interactive-chat';
import type { AIAssistView, AIAssistViewModel } from '@syncfusion/ej2-interactive-chat';
import { ButtonComponent } from '@syncfusion/ej2-angular-buttons';
import type { Button, ButtonModel } from '@syncfusion/ej2-buttons';
import { ChipListComponent } from '@syncfusion/ej2-angular-buttons';
import type { ChipList, ChipListModel } from '@syncfusion/ej2-buttons';
import { DropDownListComponent } from '@syncfusion/ej2-angular-dropdowns';
import type { DropDownList, DropDownListModel } from '@syncfusion/ej2-dropdowns';
import { NumericTextBoxComponent } from '@syncfusion/ej2-angular-inputs';
import type { NumericTextBox, NumericTextBoxModel } from '@syncfusion/ej2-inputs';
import { TextBoxComponent } from '@syncfusion/ej2-angular-inputs';
import type { TextBox, TextBoxModel } from '@syncfusion/ej2-inputs';
import { DialogComponent } from '@syncfusion/ej2-angular-popups';
import type { Dialog, DialogModel } from '@syncfusion/ej2-popups';
import { ChartComponent } from '@syncfusion/ej2-angular-charts';
import type { Chart, ChartModel } from '@syncfusion/ej2-charts';
import { QRCodeGeneratorComponent } from '@syncfusion/ej2-angular-barcode-generator';
import type { QRCodeGenerator, QRCodeGeneratorModel } from '@syncfusion/ej2-barcode-generator';


let environmentInjector: EnvironmentInjector;

export function setControlEnvironment(injector: EnvironmentInjector): void {
  environmentInjector = injector;
}

interface Control { element: HTMLElement; destroy(): void }

function mount<T extends Control>(wrapper: Type<T>, hostElement: HTMLElement, options: object) {
  const handle = createComponent(wrapper, { environmentInjector, hostElement });
  const instance = handle.instance;
  const off: (() => void)[] = [];
  for (const [key, value] of Object.entries(options)) {
    const event = Reflect.get(instance, key) as { subscribe?(listener: Function): { unsubscribe(): void } } | undefined;
    if (typeof value === 'function' && event && typeof event.subscribe === 'function') {
      const subscription = event.subscribe(value);
      off.push(() => subscription.unsubscribe());
    } else handle.setInput(key, value);
  }
  handle.changeDetectorRef.detectChanges();
  const ready = new Promise<void>((resolve) => { setTimeout(resolve); });
  return { instance, ready, destroy: () => { off.forEach((unsubscribe) => unsubscribe()); handle.destroy(); } };
}

export function mountAssistView(element: HTMLElement, options: AIAssistViewModel) {
  // These callbacks return nodes for AssistView's sanitized template pipeline.
  const uiTemplates = Object.fromEntries(Object.entries(options.uiTemplates ?? {}).map(([name, template]) => [
    name, typeof template === 'function' ? initializeCSPTemplate(function (data: unknown) {
      return (template as (input: unknown) => unknown)(data);
    }) : template
  ]));
  options = { ...options, uiTemplates };

  const host = document.createElement('div');
  host.className = 'sample-chat';
  element.append(host);
  return mount<AIAssistView>(AIAssistViewComponent, host, options);
}

export function mountButton(element: HTMLElement, options: ButtonModel) {
  return mount<Button>(ButtonComponent, element, options);
}

export function mountChips(element: HTMLElement, options: ChipListModel) {
  return mount<ChipList>(ChipListComponent, element, options);
}

export function mountDropdown(element: HTMLElement, options: DropDownListModel) {
  return mount<DropDownList>(DropDownListComponent, element, options);
}

export function mountNumeric(element: HTMLElement, options: NumericTextBoxModel) {
  return mount<NumericTextBox>(NumericTextBoxComponent, element, options);
}

export function mountText(element: HTMLElement, options: TextBoxModel) {
  return mount<TextBox>(TextBoxComponent, element, options);
}

export function mountDialog(element: HTMLElement, options: DialogModel) {
  // The Angular wrapper interprets non-string content as a TemplateRef.
  const content = options.content;
  if (!(content instanceof HTMLElement)) return mount<Dialog>(DialogComponent, element, options);
  const control = mount<Dialog>(DialogComponent, element, { ...options, content: '<div data-provider-content></div>' });
  return { ...control, ready: control.ready.then(() => {
    element.querySelector('[data-provider-content]')?.replaceWith(content);
  }) };
}

ChartComponent.Inject(BarSeries, Category, DataLabel, Tooltip);

export function mountChart(element: HTMLElement, options: ChartModel) {
  return mount<Chart>(ChartComponent, element, options);
}

export function mountQr(element: HTMLElement, options: QRCodeGeneratorModel) {
  return mount<QRCodeGenerator>(QRCodeGeneratorComponent, element, options);
}
