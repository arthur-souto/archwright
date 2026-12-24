import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig).catch((error: unknown) => {
  document.body.textContent =
    'Archwright could not start. / Não foi possível iniciar o Archwright.';
  throw error;
});
