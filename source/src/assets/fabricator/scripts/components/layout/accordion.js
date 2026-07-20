
import Context from '../../utils/context';
import BaseClass from '../../utils/base-class';
import Selectors from '../../utils/selectors';

const COMPONENT_KEY = 'collapse';
const OPEN_CLASS = '-show';
const TRANSITION_CLASS = '-transition';
const ACCORDION_OPEN = '-open';

class Collapse extends BaseClass {
  constructor(element) {
    super(element);

    this._isAnimating = false;
    this._parent = this._getParent() || null;
    this._triggers = Selectors.find(`[aria-expanded][aria-controls="${this._element.id}"]`);
    this._parentAccordion = this._element.closest('.c-accordion');
  }

  static get COMPONENT_KEY() {
    return COMPONENT_KEY;
  }

  toggle() {
    if(this._parentAccordion.classList.contains(ACCORDION_OPEN)) {
      this.hide();
    } else {
      this.show();
    }

    if(this._element.classList.contains(OPEN_CLASS)) {
      this.hide();
    } else {
      this.show();
    }
  }

  show() {
    if(this._isAnimating || this._element.classList.contains(OPEN_CLASS)) return;

    if(this._parent) {
      const targetedElements = Selectors.find(`.-collapse[data-parentid="${this._parent.id}"]`, this._parent);

            targetedElements.forEach(element => {
        if(element != this._element && element.classList.contains(OPEN_CLASS)) {
          let elementContext = Context.get(element, COMPONENT_KEY) || null;
          if(!elementContext) elementContext = new Collapse(element);
          elementContext.hide();
        }
      });
    }

    if(this._triggers.length) {
      this._triggers.forEach(trigger => {
        trigger.setAttribute('aria-expanded','true');
      });
    }

    this._isAnimating = true;

    const complete = () => {
      this._element.classList.remove(TRANSITION_CLASS);
      this._element.style.height = '';
      this._isAnimating = false;
    }

    this._element.classList.add(OPEN_CLASS);
    this._parentAccordion.classList.add(ACCORDION_OPEN);
    this._element.style.height = 0;
    this._element.classList.add(TRANSITION_CLASS);
    setTimeout(() => { complete(); }, 250);
    this._element.style.height = `${this._element.scrollHeight}px`;
  }

  hide() {
    if(this._isAnimating || !this._element.classList.contains(OPEN_CLASS)) return;    

    if(this._triggers.length) {
      this._triggers.forEach(trigger => {
        trigger.setAttribute('aria-expanded','false');
      });
    }

    this._isAnimating = true;


       const complete = () => {
      this._element.classList.remove(TRANSITION_CLASS);
      this._parentAccordion.classList.remove(ACCORDION_OPEN);
      this._element.classList.remove(OPEN_CLASS);
      this._element.style.height = '';
      this._isAnimating = false;
    }

    this._element.style.height = `${this._element.getBoundingClientRect().height}px`;
    this._element.offsetHeight;
    this._element.classList.add(TRANSITION_CLASS);
    this._element.style.height = 0;
    setTimeout(() => { complete(); }, 250);
  }

  _getParent() {
    const parentId = this._element.hasAttribute('data-parentid')? this._element.getAttribute('data-parentid') : null;
    return document.getElementById(parentId);
  }
}

export default Collapse

export const collapseComponent = () => {
  const collapseComponents = [].slice.call(document.querySelectorAll('.c-collapse[aria-expanded][aria-controls]')) || [];
  collapseComponents.forEach((element) => {
    element.addEventListener('click', function(event) {
      let selector = this.getAttribute('aria-controls'),
          target = selector? document.getElementById(selector) : null;
      if(selector === "multi-tb-acc"){
        return;
      }
      if(this.tagName === 'A') event.preventDefault();
      let context = Context.get(target, COMPONENT_KEY);
      if(!context) context = new Collapse(target);
      context.toggle();
    });
  });

};

