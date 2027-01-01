import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';


import {RouteMessageService} from "../../services/route-message.service";
import {AlertService} from "../../services/alert.service";

@Component({
    selector: 'route-message',
    templateUrl: './route-message.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class RouteMessageComponent implements OnInit {

    currentMessage: string = null;

    constructor(private routeMessageService: RouteMessageService, private alertService: AlertService) { }

    ngOnInit(): void {
        this.currentMessage = this.routeMessageService.message;
        if (this.currentMessage) this.alertService.info(this.currentMessage);
    }
}