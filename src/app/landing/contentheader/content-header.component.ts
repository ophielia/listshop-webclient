import {Component, HostListener, Inject, AfterViewInit, ViewChild, DOCUMENT, ChangeDetectionStrategy} from '@angular/core';

import { WINDOW } from '../../shared/services/windows.service';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import {AuthenticationService} from "../../shared/services/authentication.service";

@Component({
    selector: 'app-content-header',
    templateUrl: './content-header.component.html',
    styleUrls: ['./content-header.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ContentHeaderComponent implements AfterViewInit  {
  public activeClass = 'home';
  public isOpenMobile = false;
  public darkHeader = false;
  public isLoggedIn: boolean;

  constructor(
               @Inject(DOCUMENT) private document: Document,
               @Inject(WINDOW) private window,
               public breakpointObserver: BreakpointObserver,
               private authorizationService : AuthenticationService
    ) {
    }

    ngOnInit(): void {
      this.isLoggedIn = this.authorizationService.isAuthenticated();
    }

  ngAfterViewInit() {

}

   active(val) {
      this.activeClass = val;
   }

}