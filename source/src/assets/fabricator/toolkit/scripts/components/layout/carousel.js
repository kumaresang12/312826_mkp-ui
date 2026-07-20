import BaseClass from "../../utils/base-class";
import Context from "../../utils/context";
import {
    getFocusableChildren
  } from '../../utils/utilities';

const COMPONENT_KEY = 'carousel';

export class carouselElement extends BaseClass {

    constructor(element) {
        super(element);
        this._timelineContainer = this._element.querySelector('.c-carousel__scroller');
        this._timelineScroller = this._element.querySelector('.c-carousel__scroller .c-carousel__scroller-area');
        this._indicatorsContainer = this._element.querySelector('.c-carousel__scroll-wrap');
        this._cards = Array.from(this._timelineScroller.querySelectorAll(':scope > *')) || []
        this._lastCard = this._timelineScroller.querySelector(':scope > :last-child');

        this._timelineConfig = {
            TimelineContainerWidth: Number.parseInt(this._timelineScroller.clientWidth,10) || 0,
            TimelineDScrollerWidth: ()=>{
                if(Number.parseInt(this._timelineScroller.scrollWidth,10) > Number.parseInt(this._timelineScroller.clientWidth,10)){
                    return Number.parseInt(this._timelineScroller.scrollWidth,10) + ( Number.parseInt(window.getComputedStyle(this._lastCard).marginRight) ) || 0
                }
                else{
                    return Number.parseInt(this._timelineScroller.scrollWidth,10)
                }
            }, 
            TimelineScrollerLeft: Number.parseInt(this._timelineScroller.offsetLeft,10) || 0,
            TimelineHidden: function(){
                return (this.TimelineDScrollerWidth() + this.TimelineScrollerLeft) - this.TimelineContainerWidth;
            },
            TimelineIndicators: function(){
                return Math.ceil( (this.TimelineDScrollerWidth() - 20) / this.TimelineContainerWidth);
            }
        };   
        this._hasIndicators = this._element.querySelector('.c-carousel__indicators-container') ? true : false;
        this._hasFocusableCards = this._checkForFocusableCards(); 

        this._indicators = [].slice.call(this._element.querySelectorAll('.c-carousel__indicator')) || [];
        this._prevBtn = Array.from(this._element.querySelectorAll('.c-carousel__scroll-block-prev')) || [];
        this._nextBtn = Array.from(this._element.querySelectorAll('.c-carousel__scroll-block-next')) || [];
        this._hasArrows = ( this._prevBtn.length > 0 || this._nextBtn.length > 0 ) ? true : false;

        this._arrowsEvHandler = this._arrowHandler.bind(this);
        this._indicatorsEvHandler = this._indicatorsHandler.bind(this);
        this._resizeEvHandler = this._resizeHandler.bind(this);
        this._initializeEvHandler = this._initHandler.bind(this);
        this._timeOut = 450;


        if(this._element) { this._init(); }
    }

    static get COMPONENT_KEY() {
        return COMPONENT_KEY;
    }

    _updateTimeline(){
        this._timelineConfig = {
            TimelineContainerWidth: Number.parseInt(this._timelineScroller.clientWidth,10) || 0,
            TimelineDScrollerWidth: ()=>{
                if(Number.parseInt(this._timelineScroller.scrollWidth,10) > Number.parseInt(this._timelineScroller.clientWidth,10)){
                    return Number.parseInt(this._timelineScroller.scrollWidth,10) + ( Number.parseInt(window.getComputedStyle(this._lastCard).marginRight) ) || 0
                }
                else{
                    return Number.parseInt(this._timelineScroller.scrollWidth,10)
                }
            }, 
            TimelineScrollerLeft: Number.parseInt(this._timelineScroller.offsetLeft,10) || 0,
            TimelineHidden: function(){
                return (this.TimelineDScrollerWidth() + this.TimelineScrollerLeft) - this.TimelineContainerWidth;
            },
            TimelineIndicators: function(){
                return Math.ceil( (this.TimelineDScrollerWidth() - 20) / this.TimelineContainerWidth);
            }
        };   
    }

    _updateIndicators(){
        this._indicators = [].slice.call(this._element.querySelectorAll('.c-carousel__indicator')) || [];
    }

    _checkForFocusableCards(){
        return true;
        if([...this._timelineScroller.querySelectorAll( 'a, button, input, textarea, select, details,[tabindex]:not([tabindex="-1"])' )]
            .filter(el => !el.hasAttribute('disabled'))
            .filter(el => !el.classList.contains('-disabled')).length > 0){

            return true;
        }
        return false;
    }

    _init(){
        if(this._hasIndicators){
            let staticIndicators = (this._indicatorsContainer.getAttribute('data-indicators') === 'hidden');
            this._createIndicators();
            !staticIndicators && this._indicators.forEach((item)=>{ item.addEventListener('click', this._indicatorsEvHandler); });
        }

                this._hasArrows && [ ...this._prevBtn, ...this._nextBtn ].forEach((item)=>{ item.addEventListener('click', this._arrowsEvHandler); });

        document.body.addEventListener('data.myw.init', this._initializeEvHandler);
        this._element.addEventListener('data.carousel.init', this._initializeEvHandler);
        window.addEventListener('resize', this._resizeEvHandler);

        this._setTimeline(true);
        this._updateCards();
    }

    _destroy(){
        this._indicators.forEach((item)=>{ item.removeEventListener('click', this._indicatorsEvHandler); });
        this._hasArrows && [ ...this._prevBtn, ...this._nextBtn ].forEach((item)=>{ item.removeEventListener('click', this._arrowsEvHandler); });
        document.body.removeEventListener('data.myw.init', this._initializeEvHandler);
        this._element.removeEventListener('data.carousel.init', this._initializeEvHandler);
        window.removeEventListener('resize', this._resizeEvHandler);

        super.dispose();
    }

    _initHandler(event){
        if(event.target.contains(this._element) || event.target == this._element){
            this._resizeHandler();
        }
    }

    _createIndicators(){
        if(this._indicatorsContainer.querySelector('.c-carousel__indicators-wrap') !== null){
            this._indicatorsContainer.removeChild(this._indicatorsContainer.querySelector('.c-carousel__indicators-wrap'));
        }

        let staticIndicators = (this._indicatorsContainer.getAttribute('data-indicators') === 'hidden');
        let carouselIndicator__wrap = document.createElement('div');
        carouselIndicator__wrap.classList.add('c-carousel__indicators-wrap');

        for(let i=0; i < this._timelineConfig.TimelineIndicators(); i++){
            let indicator = staticIndicators ? document.createElement('div') : document.createElement('a');
            indicator.classList.add('c-carousel__indicator');

                        !staticIndicators && indicator.setAttribute('href','javascript:;');
            !staticIndicators && indicator.setAttribute('role','button');
            !staticIndicators && indicator.setAttribute('tabindex','0');
            !staticIndicators && indicator.setAttribute('title', `Go to Page ${i+1}`)

            if(i==0){
                indicator.classList.add('-active');
                !staticIndicators && indicator.setAttribute('tabindex','-1');
            }
            carouselIndicator__wrap.appendChild(indicator);            
        }
        this._indicatorsContainer.appendChild(carouselIndicator__wrap);

        this._updateIndicators();
    }

    _indicatorsHandler(event){
        this._updateTimeline();

        let el = event.currentTarget;
        let staticIndicators = (this._indicatorsContainer.getAttribute('data-indicators') === 'hidden');
        let activeIndicator = this._indicatorsContainer.querySelector('.c-carousel__indicator.-active');
        activeIndicator.classList.remove('-active');
        !staticIndicators && activeIndicator.setAttribute('tabindex', '0')
        el.classList.add('-active');
        !staticIndicators && el.setAttribute('tabindex', '-1')

        let index = this._indicators.indexOf(el);

        let amountToScroll = Math.min(this._timelineConfig.TimelineContainerWidth * index, (this._timelineConfig.TimelineDScrollerWidth() - this._timelineConfig.TimelineContainerWidth) );

                this._timelineScroller.style.left = -amountToScroll+'px';

        setTimeout(()=>{ this._setTimeline(); }, this._timeOut);
    }

    _arrowHandler(event){
        this._updateTimeline();

        let el = event.currentTarget;
        let TimelineDirection = el.classList.contains('c-carousel__scroll-block-next')? 'right' : 'left';  
        let TimelinePositionLeft = this._timelineConfig.TimelineScrollerLeft;
        let amountToScroll;

        if (TimelineDirection==="right") {
            amountToScroll = -(Math.abs(TimelinePositionLeft) + Math.min(this._timelineConfig.TimelineHidden(), this._timelineConfig.TimelineContainerWidth));
        } 
        else {
            amountToScroll = Math.min(0, (this._timelineConfig.TimelineContainerWidth + TimelinePositionLeft));
        }
        this._timelineScroller.style.left = amountToScroll+'px';

        setTimeout(()=>{ 
            this._setTimeline(); 
            if(this._hasIndicators){this._setIndicators();}
        }, this._timeOut);
    }

    _setIndicators(){
        let staticIndicators = (this._indicatorsContainer.getAttribute('data-indicators') === 'hidden');
        this._indicators.forEach( el => { 
            el.classList.remove('-active');  
            !staticIndicators && el.setAttribute('tabindex','0'); 
        });
        let index = Math.ceil(Math.abs(this._timelineConfig.TimelineScrollerLeft) / this._timelineConfig.TimelineContainerWidth);
        if(index < 0) index = 0;
        this._indicators[index].classList.add('-active');
        !staticIndicators && this._indicators[index].setAttribute('tabindex','-1');
    }

    _setTimeline(init=false){
        this._updateTimeline();

        if(this._hasArrows){
            this._nextBtn.forEach((item)=>{item.classList.toggle('disabled', (this._timelineConfig.TimelineHidden() <= 1));})
            this._prevBtn.forEach((item)=>{item.classList.toggle('disabled', (this._timelineConfig.TimelineScrollerLeft >=-1));})

                        if(this._timelineConfig.TimelineHidden() <= 1) { this._nextBtn.forEach((item)=>{item.disabled = true; item.setAttribute('tabindex','-1'); item.setAttribute('aria-hidden','true'); }) } 
            else { this._nextBtn.forEach((item)=>{item.disabled = false; item.setAttribute('tabindex','0'); item.setAttribute('aria-hidden','false'); }) }

                        if(this._timelineConfig.TimelineScrollerLeft >=-1) { this._prevBtn.forEach((item)=>{item.disabled = true; item.setAttribute('tabindex','-1'); item.setAttribute('aria-hidden','true'); }) } 
            else { this._prevBtn.forEach((item)=>{item.disabled = false; item.setAttribute('tabindex','0'); item.setAttribute('aria-hidden','false'); }) }
        }

        if(init && this._indicators.length > 0){
            this._indicators.forEach((el)=>{el.classList.remove('-active');}); 
            this._indicators[0].classList.add('-active');
        }

        !init && this._updateCards(true);
    }

    _updateCards(init = false){
        let activePage = Math.ceil(Math.abs(this._timelineConfig.TimelineScrollerLeft) / this._timelineConfig.TimelineContainerWidth);
        let sampleEl = this._timelineScroller.querySelector('.c-carousel__scroller-card'); 
        let sampleStyle = window.getComputedStyle(sampleEl);
        let widthOfCard = sampleEl.offsetWidth + parseFloat(sampleStyle.marginLeft) +  parseFloat(sampleStyle.marginRight);
        let cardsPerPage = Math.floor((this._timelineConfig.TimelineContainerWidth) / widthOfCard);
        if(cardsPerPage < 1) { cardsPerPage = 1; }

        let targetArray = Array.from(this._timelineScroller.querySelectorAll('.c-carousel__scroller-card')) || [];

        let lowerLimit = 0 + (activePage * cardsPerPage);
        let upperLimit = cardsPerPage + (activePage * cardsPerPage);
        let buffer = 0;

        if(upperLimit > (targetArray.length)) {
            buffer = upperLimit - targetArray.length;
        }

        lowerLimit -= buffer; upperLimit -= buffer;

        targetArray.forEach((el)=> {
            el.setAttribute('aria-hidden','true');
            el.setAttribute('tabindex', '-1');

            let arr = getFocusableChildren(el);
            arr.forEach((item)=>{
                item.setAttribute('aria-hidden','true');
                item.setAttribute('tabindex', '-1');            
            })
        });
        targetArray.slice(lowerLimit, upperLimit).forEach((el)=> {
            el.setAttribute('aria-hidden','false');
            el.setAttribute('tabindex', '0');

            let arr = getFocusableChildren(el);
            arr.forEach((item)=>{
                item.setAttribute('aria-hidden','false');
                item.setAttribute('tabindex', '0');            
            })
        });

        init && targetArray[lowerLimit].focus({preventScroll: true});
    }

    _resizeHandler(){
        this._timelineScroller.setAttribute('style',`left : 0px`)

        this._updateTimeline();

        if(this._hasIndicators){
            let staticIndicators = (this._indicatorsContainer.getAttribute('data-indicators') === 'hidden');
            this._indicators.forEach((item)=>{ item.removeEventListener('click', this._indicatorsEvHandler); });
            this._createIndicators();
            !staticIndicators && this._indicators.forEach((item)=>{ item.addEventListener('click', this._indicatorsEvHandler); });
        }

        setTimeout(()=>{ this._setTimeline(true); this._updateCards(); }, this._timeOut);
    }

    static carouselInterface(element) {
        let context = Context.get(element, COMPONENT_KEY);
        if (!context) {
            return new carouselElement(element);
        }
    }
}




export const carouselINIT = () =>{
    if(!document.querySelector('.c-carousel')){
        return;
    }

    let carousels = [].slice.call(document.querySelectorAll('.c-carousel__wrap')) || [];
    let elements = carousels.map(item => carouselElement.carouselInterface(item));


}