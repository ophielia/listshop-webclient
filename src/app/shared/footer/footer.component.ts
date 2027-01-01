import { Component, HostListener, ChangeDetectionStrategy } from '@angular/core';
import { ColorPickerService } from '../../shared/services/color-picker.service';
import packageJson from '../../../../package.json';

@Component({
    selector: 'app-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class FooterComponent {
  public showScroll: boolean;
  public showScrollHeight = 500;
  public hideScrollHeight = 10;
  public open = false;
  today: number = Date.now();
  public version: string = packageJson.version;

  constructor(public customize: ColorPickerService) { }

  onActivate() {
    const scrollToTop = window.setInterval(() => {
      const pos = window.pageYOffset;
      if (pos > 0) {
        window.scrollTo(0, pos - 20); // how far to scroll on each step
      } else {
        window.clearInterval(scrollToTop);
      }
    }, 16);
  }

  openPicker() {
    this.open = !this.open;
  }

  customizeColorScheme(val) {
    this.customize.setColorScheme(val);
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    if ((window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop) > this.showScrollHeight) {
      this.showScroll = true;
    } else if (this.showScroll && (window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop) < this.hideScrollHeight) {
      this.showScroll = false;
    }
  }
}
