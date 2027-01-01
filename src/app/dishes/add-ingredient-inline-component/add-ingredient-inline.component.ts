import {Component, ChangeDetectionStrategy} from '@angular/core';
import {EditIngredientInlineComponent} from "../edit-ingredient-inline/edit-ingredient-inline.component";
import {FoodService} from "../../shared/services/food.service";
import {NGXLogger} from "ngx-logger";
import {TagTreeService} from "../../shared/services/tag-tree.service";
import {Ingredient} from "../../model/Ingredient";

@Component({
    selector: 'app-add-ingredient-inline',
    templateUrl: './add-ingredient-inline.component.html',
    styleUrls: ['./add-ingredient-inline.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AddIngredientInlineComponent extends EditIngredientInlineComponent {
    doneText: string = "add";

    constructor(
        foodService: FoodService,
        logger: NGXLogger,
        tagTreeService: TagTreeService
    ) {
        super(foodService, logger, tagTreeService);
        this.isEditAmount.next(false);
        this.ingredient = new Ingredient();
        this.debugTokens = false;
    }

    ngOnInit(): void {
    }

}
