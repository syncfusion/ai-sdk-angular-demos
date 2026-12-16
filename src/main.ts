import { provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { registerLicense } from '@syncfusion/ej2-base';
import { license } from '@sample-browser/license';
import { AppComponent } from './app/app.component';
import { initTheme } from './browser/theme';

if (license) registerLicense(license);
initTheme();
bootstrapApplication(AppComponent, { providers: [provideZoneChangeDetection()] }).catch(console.error);
