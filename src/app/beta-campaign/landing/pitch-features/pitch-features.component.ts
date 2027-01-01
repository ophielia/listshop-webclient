import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'app-pitch-features',
    templateUrl: './pitch-features.component.html',
    styleUrls: ['./pitch-features.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class PitchFeaturesComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
