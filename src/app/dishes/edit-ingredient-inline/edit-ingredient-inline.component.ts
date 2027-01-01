import {Component, EventEmitter, Input, OnDestroy, OnInit, Output, ChangeDetectionStrategy} from '@angular/core';
import {IToken, Token, TokenType} from "./token";
import {TextAndSelection} from "../ingredient-input/text-and-selection";
import {ISuggestion} from "../../model/suggestion";
import {FoodService} from "../../shared/services/food.service";
import {NGXLogger} from "ngx-logger";
import {BehaviorSubject, Subject, Subscription} from "rxjs";
import {GroupType} from "../../shared/services/tag-tree.object";
import {Tag} from "../../model/tag";
import {TagTreeService} from "../../shared/services/tag-tree.service";
import {ITokenList, TokenList} from "./token-list";
import {IIngredient, Ingredient} from "../../model/Ingredient";

@Component({
    selector: 'app-edit-ingredient-inline',
    templateUrl: './edit-ingredient-inline.component.html',
    styleUrls: ['./edit-ingredient-inline.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class EditIngredientInlineComponent implements OnInit, OnDestroy {
    private allSuggestions: ISuggestion[] = [];
    private doubleSuggestions: ISuggestion[] = [];
    private doubleTokenStart: string;
    public tokenList: ITokenList = new TokenList();
    private keyLock: boolean = false;

    @Input() set ingredient(value: Ingredient) {
        if (!value) {
            return;
        }
        if (!this._ingredient || !this._ingredient.tag || !this._ingredient.tag.tag_id ||
            (value.tag && this._ingredient.tag && value.tag.tag_id != this._ingredient.tag.tag_id) ||
            (this._ingredient.original_tag_id && this._ingredient.original_tag_id != value.original_tag_id)) {
            this.clearDecksForNewIngredient();
            // console.log("new ingredient here");
            this.initializeForNewIngredient(value);
        }

        this._ingredient = value;
    }

    @Input() showCancel: boolean = true;
    @Output() editedIngredient: EventEmitter<Ingredient> = new EventEmitter<Ingredient>();
    @Output() cancelEdit: EventEmitter<Boolean> = new EventEmitter<Boolean>();

    private ingredientStartText = new BehaviorSubject<string>("");
    startText$ = this.ingredientStartText.asObservable();

    isEditAmount = new BehaviorSubject<boolean>(true);
    isEditAmount$ = this.isEditAmount.asObservable();

    skipFirstKeyPress = false;
    lastEntry: string = "";

    private sendResult = new Subject<boolean>();
    sendResult$ = this.sendResult.asObservable();

    private unsubscribe: Subscription[] = [];

    debugTokens = false;
    _ingredient: IIngredient;
    loading = false;
    groupTypeNoGroups: GroupType = GroupType.ExcludeGroups;
    currentSuggestions: ISuggestion[] = [];
    ingredientErrors: String[] = [];

    ERROR_TOO_SMALL = "ERROR_TOO_SMALL";
    ERROR_BAD_FRACTION = "ERROR_BAD_FRACTION";
    ERROR_DECIMAL_AND_FRACTION = "ERROR_DECIMAL_AND_FRACTION";
    ERROR_NO_QUANTITY = "ERROR_NO_QUANTITY";

    constructor(
        private foodService: FoodService,
        private logger: NGXLogger,
        private tagTreeService: TagTreeService
    ) {
    }

    ngOnInit(): void {
        if (this._ingredient && this._ingredient.raw_entry && this._ingredient.raw_entry.trim().length > 0) {
            this.ingredientStartText.next(this._ingredient.raw_entry);
        }
        if (!this.loading) {
            this.getSuggestionsForTag();
        }
    }

    ngOnDestroy(): void {
        this.unsubscribe.forEach(s => s.unsubscribe())
    }

    getSuggestionsForTag() {
        let promise = this.foodService
            .getSuggestionsForTag(this._ingredient.tag.tag_id, this._ingredient.is_liquid);
        promise.then(data => {
            // console.log("received suggestions: " + this.currentSuggestions);
            this.doubleSuggestions = data.filter(s => s.text.trim().indexOf(" ") > 0);
            this.allSuggestions = data.sort((a, b) => {
                const lowerA = a.text.trim().toLowerCase();
                const lowerB = b.text.trim().toLowerCase();
                if (lowerA < lowerB) return -1;
                if (lowerA > lowerB) return 1;
                return 0;
            });

            this.currentSuggestions = this.allSuggestions;
        })
    }

    // input / callback
    mapSuggestions = (stringToMatch: string, lastToken: string) => {

        //// console.log("inner map suggestions suggestions: " + this.currentSuggestions);
        // console.log("inner map suggestions stringToMatch:" + stringToMatch + "; lasttoken:" + lastToken);
        let suggestions: string[] = new Array();
        if (lastToken && this.doubleSuggestions != null && this.doubleSuggestions.length > 0) {
            // console.log("inner map suggestions last token suggestions:");
            let doubleTokenSearch = this.doubleTokenStart + " " + stringToMatch.trim();
            let doubleTokenResults = this.doubleSuggestions
                .filter(s => s.text.toLowerCase().startsWith(doubleTokenSearch.toLowerCase().trim()))
                .map(s => s.text);
            suggestions = suggestions.concat(doubleTokenResults);
        }
        let results = this.currentSuggestions
            .filter(s => s.text.toLowerCase().startsWith(stringToMatch.toLowerCase().trim()))
            .map(s => s.text);
        suggestions = suggestions.concat(results);

        // console.log("inner map suggestions suggestions:" + suggestions);


        return suggestions;
    }

    processTextInput(textAndSelection: TextAndSelection) {
        this.processTokensForInput(textAndSelection);
    }

    processLastEntry(lastEntry: string) {
        // console.log("IN EDIT " + lastEntry);
        this.lastEntry = lastEntry;
    }

    private clearDecksForNewIngredient() {
        if (!this._ingredient) {
            return;
        }
        if (this._ingredient.raw_entry) {
            this.ingredientStartText.next(this._ingredient.raw_entry);
        } else {
            this.ingredientStartText.next("");
        }
        this.tokenList.listOfTokens = [];
        this.ingredientErrors = [];
    }

    finalizeInput() {
        // solicit last entry from  input
        this.sendResult.next(true);
    }

    processTokensForInput(textAndSelection: TextAndSelection) {
        var processingString = " " + textAndSelection.text + " ";
        var newTokenList = new Array<Token>();
        // remove all processed tokens from string
        if (this.tokenList && this.tokenList.listOfTokens.length > 0) {
            var list = processingString.split(' ')
                .filter(i => i.trim().length > 0)

            for (let existingToken of this.tokenList.listOfTokens) {
                if (existingToken.text.indexOf(" ") < 0) {
                    if (list.includes(existingToken.text)) {
                        processingString = processingString.replace(existingToken.matchingText, " ");
                    }
                } else {
                    processingString = processingString.replace(existingToken.text, " ");
                }
            }
        }

        if (processingString.trim().length > 0) {

            // console.log("processForInput: processing:" + processingString + ",text: " + textAndSelection.text + "; doubleTokenStart: " + doubleTokenStart);

            // process remaining tokens
            var textToProcess;
            if (textAndSelection.selected) {
                textToProcess = textAndSelection.selected.trim();
            } else {
                // check double token start
                textToProcess = processingString.trim();
            }
            var token = this.createTokenForText(textToProcess);
            if (token) {
                newTokenList.push(token);
            }
            this.checkDoubleToken(textToProcess, processingString.trim());
            // console.log("processForInput end: text: " + textAndSelection.text + "; doubleTokenStart: " + doubleTokenStart);
        }

        this.reconcileTokenList(textAndSelection.text, newTokenList);
        if (textAndSelection.final) {
            this.passChangesOn(textAndSelection);
        }
    }

    checkDoubleToken(processedText: string, value: string) {
        // console.log("check double token: " + this.doubleTokenStart);
        // clear the token, and potentially set new token
        // look for double token starting with string
        var checkExistance = this.doubleSuggestions
            .filter(dt => dt.text.trim().startsWith(value.trim() + " "));
        if (checkExistance && checkExistance.length > 0 && value.trim().indexOf(" ") < 0) {
            this.doubleTokenStart = value.trim();
        } else {
            this.doubleTokenStart = undefined;
        }


    }

    reconcileTokenList(text: string, newTokenList: Token[]) {
        var processingString = " " + text + " ";
        // first remove the new token (should only be 1 - but it's in a list
        for (let token of newTokenList) {
            if (processingString.indexOf(token.text) >= 0) {
                processingString = processingString.replace(token.matchingText, " ");
            }

        }
        // put existing tokens in map
        for (let existing of this.tokenList.listOfTokens) {
            if (existing.text.trim().length > 0 &&
                processingString.indexOf(existing.text.trim()) >= 0) {
                processingString = processingString.replace(existing.matchingText, " ");
                newTokenList.push(existing);
            }
        }


        this.tokenList.listOfTokens = newTokenList;

    }

    createTokenForText(text: string) {
        // console.log("createTokenForText: text:" + text);
        if (text.match(/\d*\.\d*/)) {
            var token = new Token();
            token.text = text.trim();
            token.matchingText = " " + token.text + " ";
            token.type = TokenType.DecimalNumber;
            return token;
        } else if (text.match(/\d+\s*\/\s*\d+/)) {
            var token = new Token();
            token.text = text.trim();
            token.matchingText = " " + token.text + " ";
            token.type = TokenType.Fraction;
            return token;
        } else if (text.match(/\d+\s*-\s*\d+/)) {
            var token = new Token();
            var cleanedText = text.replace(/\s/, '');
            token.text = cleanedText;
            token.matchingText = " " + text.trim() + " ";
            token.type = TokenType.Range;
            return token;
        } else if (text.match(/[0-9]+/)) {
            // whole number match
            var token = new Token();
            token.text = text.trim();
            token.matchingText = " " + token.text + " ";
            token.type = TokenType.WholeNumber;
            return token;
        } else if (this.doubleTokenStart && this.doubleTokenStart != text.trim()) {
            // console.log("createTokenForText - double: text:" + text);
            // first attempt with double token
            var token = this.mapTextToToken(this.doubleTokenStart.trim() + " " + text.trim());
            // console.log("createTokenForText - double: token:" + token);
            if (!token) {
                token = this.mapTextToToken(text.trim());
            }
            this.doubleTokenStart = null;
            return this.tokenOrDefault(token, text.trim());
        } else {
            // check suggestions
            var token = this.mapTextToToken(text.trim());
            return this.tokenOrDefault(token, text.trim());
        }
        // not a number or fraction - doesn't match suggestion
        // will return this as a marker token
        return this.defaultToken(text);
    }

    defaultToken(text: string) {
        return Token.defaultFromText(text);
    }

    tokenOrDefault(token: IToken, text: string) {
        if (token) {
            return token;
        }
        return this.defaultToken(text);
    }

    mapTextToToken(text: string): IToken {
        var caseInsensitive = this.caseInsensitiveMatches(text);
        if (this.singleResult(caseInsensitive)) {
            return Token.fromSuggestion(this.singleResult(caseInsensitive));
        } else if (caseInsensitive && caseInsensitive.length > 1) {
            var caseSensitive = this.caseSensitiveMatches(text);
            if (this.singleResult(caseSensitive)) {
                return Token.fromSuggestion(this.singleResult(caseSensitive));
            }
            return Token.fromSuggestion(caseInsensitive[0]);
        }
        return undefined;
    }

    private singleResult(suggestionArray: ISuggestion[]) {
        if (suggestionArray && suggestionArray.length == 1)
            return suggestionArray[0];
    }

    caseInsensitiveMatches(text: string) {
        return this.allSuggestions
            .filter(t => t.text.toLowerCase().trim() == text.toLowerCase().trim());
    }

    caseSensitiveMatches(text: string) {
        return this.allSuggestions
            .filter(t => t.text.trim() == text.trim());
    }

    private passChangesOn(text: TextAndSelection) {
        this.checkDashesAndSlashes(text);

        // assemble tokens in ingredient , and emit
        var list = this.tokenList.listOfTokens;
        var errors = new Map<String, String>();
        var quantityExists = false;
        var partialCount = 0;
        var ingredient = this.clearedIngredient();
        for (let token of list) {
            switch (token.type) {
                case TokenType.WholeNumber:
                    if (!ingredient.amount.whole_quantity) {
                        quantityExists = true;
                        ingredient.amount.whole_quantity = Number(token.text);
                    }
                    break;
                case TokenType.Range:
                    if (!ingredient.amount.whole_quantity) {
                        quantityExists = true;
                        var rangeValues = token.text.split("-");
                        var upperRange = rangeValues[rangeValues.length - 1].trim();
                        ingredient.amount.whole_quantity = Number(upperRange);
                    }
                    break;
                case TokenType.DecimalNumber:
                    if (!ingredient.amount.quantity) {
                        quantityExists = true;
                        partialCount += 1;
                        ingredient.amount.quantity = Number(token.text);
                        if (ingredient.amount.quantity <= 0.10) {
                            errors.set(this.ERROR_TOO_SMALL, "Please enter a larger quantity");
                        }
                    }
                    break;
                case TokenType.Fraction:
                    if (ingredient.amount.fractional_quantity == "") {
                        quantityExists = true;
                        partialCount += 1;
                        ingredient.amount.fractional_quantity = token.text;
                        if (!this.isFractionValid(token.text)) {
                            errors.set(this.ERROR_BAD_FRACTION, "Please use a denominator of 2, 3, 4 or 8");
                        }
                    }
                    break;
                case TokenType.Unit:
                    if (ingredient.amount.unit_id == "") {
                        ingredient.amount.unit_id = token.id;
                    }
                    break;
                case TokenType.UnitSize:
                case TokenType.Marker:
                    ingredient.raw_modifiers.push(token.text);
            }
        }
        // check quantity > 0.11
        if (partialCount > 1) {
            //error multiple partials
            errors.set(this.ERROR_DECIMAL_AND_FRACTION, "Please use either a decimal or a fraction, but not both.");
        }
        if (!quantityExists && text.text.trim().length > 0) {
            errors.set(this.ERROR_NO_QUANTITY, "Please enter a quantity.");
        }

        if (errors.size > 0) {
            this.ingredientErrors = Array.from(errors.values());
            return;
        }
        this.ingredientErrors = [];

        ingredient.raw_entry = text.text;
        this.clearDecksForNewIngredient();
        this.editedIngredient.emit(ingredient);
        this.isEditAmount.next(false);
    }

    checkDashesAndSlashes(text: TextAndSelection) {
        var textWithSpaces = " " + text.text + " ";
        var slashAndDashFound = false;
        if (textWithSpaces.match(/\s+(\d+)\s+-\s+(\d+)\s+/)) {
            slashAndDashFound = true;
            textWithSpaces = textWithSpaces.replace(/\s+(\d+)\s*-\s*(\d+)\s+/, " $1-$2 ");
        }
        if (textWithSpaces.match(/\s+(\d+)\s+\/\s+(\d+)\s+/)) {
            slashAndDashFound = true;
            textWithSpaces = textWithSpaces.replace(/\s+(\d+)\s*\/\s*(\d+)\s+/, " $1/$2 ");
        }
        if (slashAndDashFound) {
            text.text = textWithSpaces.trim();
            this.processTextInput(text);
        }
    }


    clearedIngredient() {
        var newIngredient = Ingredient.clone(this._ingredient);
        newIngredient.amount.whole_quantity = undefined;
        newIngredient.amount.fractional_quantity = "";
        newIngredient.amount.unit_id = "";
        newIngredient.raw_modifiers = [];
        newIngredient.raw_entry = "";

        return newIngredient;
    }

    saveFromTag() {
        if (!this._ingredient || !this._ingredient.tag.tag_id || this._ingredient.tag.tag_id == "0") {
            this.cancelAddIngredient()
            return;
        }
        this._ingredient.raw_entry = this.lastEntry
        this.editedIngredient.emit(this._ingredient);
        this.isEditAmount.next(false);
    }

    beginEditTag() {
        if (this._ingredient.raw_entry) {
            this.ingredientStartText.next(this._ingredient.raw_entry);
        } else if (this.lastEntry) {
            this.ingredientStartText.next(this.lastEntry);
        } else {
            this.ingredientStartText.next("");
        }
        this.isEditAmount.next(false);
    }

    beginEditAmount() {

        this.isEditAmount.next(true);
    }

    cancelAddIngredient() {
        this.isEditAmount.next(true);
        this.clearDecksForNewIngredient();
    }

    cancelEditTag() {
        this.isEditAmount.next(true);
    }

    isShowErrors() {
        return true; //return this.ingredientErrors.length > 0;
    }

    amountDisplayWhileEditingTag() {
        if (this._ingredient.raw_entry && this._ingredient.raw_entry.trim().length > 0) {
            return this._ingredient.raw_entry;
        }
        return "Edit Amount";
    }

    changeTag(tag: Tag) {
        // console.log("skipping first key press");
        this.skipFirstKeyPress = true;
        if (!this._ingredient) {
            this._ingredient = new Ingredient();
        }
        if (!this._ingredient.original_tag_id ||
            this._ingredient.original_tag_id.trim().length == 0) {
            this._ingredient.original_tag_id = this._ingredient.tag.tag_id;
        }
        this._ingredient.tag = {
            tag_id: tag.tag_id,
            name: tag.name,
            tag_type: tag.tag_type
        };
        let lookupTag = this.tagTreeService.retrieveTag(tag.tag_id);
        this._ingredient.is_liquid = lookupTag ? lookupTag.is_liquid : false;
        this.getSuggestionsForTag();
        // console.log("edit amount true 3");
        this.isEditAmount.next(true);
    }

    showDone() {
        return (this._ingredient && this._ingredient.tag.name
            && this._ingredient.tag.name.length > 0);

    }

    setTag(tag: Tag) {
        // console.log("addIngredient")
        this.skipFirstKeyPress = true
        if (!this._ingredient) {
            this._ingredient = new Ingredient();
        }
        this._ingredient.tag = {
            tag_id: tag.tag_id,
            name: tag.name,
            tag_type: tag.tag_type
        };
        let lookupTag = this.tagTreeService.retrieveTag(tag.tag_id);
        this._ingredient.is_liquid = lookupTag ? lookupTag.is_liquid : false;
        this.getSuggestionsForTag();
        // console.log("edit amount true 4");
        this.isEditAmount.next(true);

    }

    ingredientNameDisplay() {
        if (this._ingredient && this._ingredient.tag.name
            && this._ingredient.tag.name.length > 0) {

            return this._ingredient.tag.name;
        }
        return "Enter Ingredient";
    }

    private initializeForNewIngredient(ingredient: Ingredient) {
        if (!ingredient || !ingredient.raw_entry || !ingredient.tag.tag_id ||
            ingredient.raw_entry.trim().length == 0) {
            return;
        }

        let promise = this.foodService
            .getSuggestionsForTag(ingredient.tag.tag_id, ingredient.is_liquid);
        promise.then(data => {
            // console.log("received suggestions: " + this.currentSuggestions);
            this.doubleSuggestions = data.filter(s => s.text.trim().indexOf(" ") > 0);
            this.allSuggestions = data;
            this.currentSuggestions = data;
            // split entry into tokens, and process each
            var stringTokens = ingredient.raw_entry.split(" ");
            var builtString = "";
            for (var i = 0; i < stringTokens.length; i++) {
                builtString = builtString + " " + stringTokens[i];
                this.processTokensForInput(new TextAndSelection(builtString, null));
            }

        })
    }


    cancelIngredientEdit() {
        this.cancelEdit.emit(true);
    }

    private isFractionValid(fractionText: string) {
        var fractionCheck = fractionText.split("/");
        var denominator = fractionCheck[1].trim();
        return ['2', '3', '4', '8'].includes(denominator);
    }

    tagPlaceholder() {
        if (this._ingredient && this._ingredient.tag.name
            && this._ingredient.tag.name.length > 0) {

            return this._ingredient.tag.name;
        }
        return "Ingredient";
    }


}








