import {Observable} from 'rxjs';
import {debounceTime, map} from 'rxjs/operators';
import {Component, EventEmitter, Input, Output, ChangeDetectionStrategy} from '@angular/core';
import {type IDish} from "../../../model/dish";

@Component({
    selector: 'app-dish-select',
    templateUrl: './dish-select.component.html',
    styleUrls: ['./dish-select.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class DishSelectComponent {
    @Output() dishSelected: EventEmitter<IDish> = new EventEmitter<IDish>();
    @Output() cancelSelectDish: EventEmitter<boolean> = new EventEmitter<boolean>();
    @Input() showText: string;
    @Input() showCancelButton: boolean = false;
    @Input() dishList: IDish[];


    query = "";

    searchDishes = (terms: Observable<string>) => terms.pipe(
        debounceTime(300),
        map(query => {
            const term = query.toLocaleLowerCase();
            return term && this.dishList
                ? this.dishList.filter(dish => dish.name?.toLocaleLowerCase().includes(term))
                : [];
        })
    );

    dishName = (dish: IDish) => dish.name;

    selectDish(dish: IDish) {
        this.dishSelected.emit(dish);
        this.query = "";
    }

    cancelDishInput() {
        this.cancelSelectDish.emit(true);
    }
}
