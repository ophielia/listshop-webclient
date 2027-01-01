import {debounceTime, map} from 'rxjs/operators';
import {Component, EventEmitter, Input, OnDestroy, OnInit, Output, ChangeDetectionStrategy} from '@angular/core';
import {ITag, Tag} from "../../../model/tag";
import {Dish} from "../../../model/dish";
import TagType from "../../../model/tag-type";
import {Observable, Subscription} from "rxjs";
import {TagService} from "../../services/tag.service";
import {TagTreeService} from "../../services/tag-tree.service";
import {ContentType, GroupType, TagTree} from "../../services/tag-tree.object";
import {NGXLogger} from "ngx-logger";


@Component({
    selector: 'app-tag-select-inline',
    templateUrl: './tag-select-inline.component.html',
    styleUrls: ['./tag-select-inline.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class TagSelectInlineComponent implements OnInit, OnDestroy {
    unsubscribe: Subscription[] = [];
    @Output() tagSelected: EventEmitter<ITag> = new EventEmitter<ITag>();
    @Output() cancelAddTag: EventEmitter<boolean> = new EventEmitter<boolean>();
    @Output() createTag: EventEmitter<ITag> = new EventEmitter<ITag>();
    @Input() tagTypes: string;
    @Input() groupType: GroupType = GroupType.All;

    @Input() showCancelButton: boolean = false;
    @Input() allowAdd: boolean = false;
    @Input() placeholderText: string;

    tagList: ITag[];

    query = "";

    name: string;
    loaded: boolean = false;

    dish: Dish = <Dish>{dish_id: "", name: "", description: ""};
    showAddTags: boolean;

    allTagTypes: string[];


    constructor(private logger: NGXLogger,
                private tagService: TagService,
                private tagTreeService: TagTreeService) {
        this.allTagTypes = TagType.listAll();
    }

    ngOnInit() {
        this.showAddTags = false;

        let tagTypesAsArray = this.tagTypes.split(",")

        let $sub = this.tagTreeService.allContentList(TagTree.BASE_GROUP,
            ContentType.All, this.groupType, tagTypesAsArray)
            .subscribe(data => {
                this.logger.debug("in subscribe in tag-select. data: " + data.length)
                this.tagList = data;
                this.loaded = true;
            });
        this.unsubscribe.push($sub);

    }

    searchTags = (terms: Observable<string>) => terms.pipe(
        debounceTime(200),
        map(query => {
            const term = query.toLocaleLowerCase();
            const results = term && this.loaded && this.tagList
                ? this.tagList.filter(tag => tag.name.toLocaleLowerCase().includes(term))
                : [];
            this.showAddTags = !!term && this.loaded && this.allowAdd && !results.length;
            return results;
        })
    );

    selectTag(tag: ITag) {
        this.tagSelected.emit(tag);
        this.cancelAdd();
    }

    cancelAdd() {
        this.showAddTags = false;
        this.query = "";
    }

    isIncluded(tagtype: string) {
        if (!this.allowAdd) {
            return false;
        }
        return this.tagTypes.indexOf(tagtype) >= 0;

    }

    cancelSelectTag() {
        this.cancelAddTag.emit(true);
    }


    add(tagtype: string) {
        let tag = new Tag();
        tag.tag_type = tagtype;
        tag.name = this.query;
        this.createTag.emit(tag);
        this.cancelAdd();
    }

    ngOnDestroy() {
        this.unsubscribe.forEach(s => s.unsubscribe());

    }

    isRatingTag(tag_type: any) {
        return tag_type == TagType.Rating;
    }
}


