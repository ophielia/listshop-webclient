import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';


import { Router, type Event, NavigationStart, RoutesRecognized,
  RouteConfigLoadStart, RouteConfigLoadEnd,
  NavigationEnd, NavigationCancel, NavigationError } from '@angular/router';

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class HomeComponent implements OnInit {
    ngOnInit(): void {
        //throw new Error("Method not implemented.");
    }



  constructor(private router: Router) {
    router.events.subscribe( (event: Event) => {
    if (event instanceof NavigationStart) {
      // Navigation started.
    } else if (event instanceof NavigationEnd) {
      // Navigation Ended Successfully.
    /*
      this.isLogin = event.url.includes("login");
      this.isSignup = !this.isLogin;
     */
    }

  });
}

}
