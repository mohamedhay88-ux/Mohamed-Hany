import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import localeAr from '@angular/common/locales/ar';

// Register Arabic locale data for DatePipe
registerLocaleData(localeAr);

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  showSplash = signal<boolean>(true);

  ngOnInit() {
    // Hide splash screen after 3.5 seconds
    setTimeout(() => {
      this.showSplash.set(false);
    }, 3500);
  }
}