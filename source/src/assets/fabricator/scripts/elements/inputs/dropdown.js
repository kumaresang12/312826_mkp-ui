
import * as Popper from '@popperjs/core';

import {
  isElementDisabled,
  setFocusToFirstItem
} from '../../utils/utilities';
import Context from '../../utils/context';
import BaseClass from '../../utils/base-class';

const COMPONENT_KEY = 'dropdown';
const OPEN_CLASS = '-open';

class Dropdown extends BaseClass {
  constructor(element) {
    super(element);

    this._parent = this._element.closest('.c-dropdown');
    this._dropdown = this._getDropdownElement();
    this._firstMenuitem = false;
    this._lastMenuitem = false;
    this._popper = null;
    this._watchClick_var = this._watchClickOutside.bind(this);    
    this._selectableOptions = [].slice.call(this._dropdown.querySelectorAll('a.c-dropdown-item:not(:disabled):not(.disabled), button.c-dropdown-item:not(:disabled):not(.disabled)')) || [];

    this._itemClickEvHandler = this._itemClickHandler.bind(this);
    if (this._parent && this._dropdown) this._init();
  }

  static get COMPONENT_KEY() {
    return COMPONENT_KEY;
  }

  _getDropdownElement() {
    if (!this._parent) return null;
    return this._parent.querySelector('.c-dropdown-menu') || null;
  }

  _isOpen() {
    return this._element.getAttribute('aria-expanded') === 'true' && this._parent.classList.contains(OPEN_CLASS);
  }

  _isDisabled() {
    return isElementDisabled(this._element) || false;
  }

  _getMenuElement() {
    return this._parent.querySelector('.c-dropdown-menu') || null;
  }

  _init() {
    this._element.setAttribute('aria-haspopup', 'true');

    this._element.addEventListener('click', event => {
      event.preventDefault();
      this.toggle(event);
    });


    let selfCloseElements = [].slice.call(this._dropdown.querySelectorAll('.-dismiss-dropdown')) || [];
    selfCloseElements.forEach(node => {
      node.addEventListener('click', event => {
        event.preventDefault();
        this._hide();
        this._element.focus();
      });
    });

    this._element.addEventListener('keydown', this._menuKeyHandler.bind(this));
    this._dropdown.addEventListener('keydown', this._menuKeyHandler.bind(this));
    this._selectableOptions.forEach((item)=>{
      item.addEventListener('click',this._itemClickEvHandler);
    })
  }

  _itemClickHandler(){
    this._hide();
  }

  _menuKeyHandler(event) {
    const isActive = this._isOpen();
    const menuitems = [].slice.call(this._dropdown.querySelectorAll('a.c-dropdown-item:not(:disabled):not(.disabled), button.c-dropdown-item:not(:disabled):not(.disabled), .-selectable.c-dropdown-item:not(:disabled):not(.disabled)')) || [];

        if( !(event.key==='Tab' || event.key==='Escape' || event.key==='Enter' || event.key==='ArrowUp' || event.key==='ArrowDown' || event.key === 'Space' || event.key === ' ') ) return;
    if(isActive && (event.key === 'Space' || event.key === ' ')) return;

    if (!isActive && event.key === 'Tab') return;

    if (isActive && event.key === 'Tab') {
      this._hide();
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (this._isDisabled()){ 
      return; 
    }

    if (event.key === 'Escape') {
      this._hide();
      this._element.focus();
      return;
    }
    if (!isActive && (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'Enter' || event.key === 'Space' || event.key === ' ')) {
      this._show();
      if (!menuitems.length) return;
      (event.key === 'ArrowUp') ? menuitems[menuitems.length - 1].focus() : menuitems[0].focus();
      return;
    }

    if (isActive && (event.key === 'Enter' || event.key === 'Tab')) {
      this._hide();
      return;
    }

    if (!menuitems.length) return;

    let menuitemIndex = menuitems.indexOf(event.target);

    if (event.key === 'ArrowUp') menuitemIndex--;

    if (event.key === 'ArrowDown') menuitemIndex++;

    menuitemIndex = (event.key === 'ArrowUp' && menuitemIndex < 0) ? menuitems.length - 1 : menuitemIndex;

    menuitemIndex = (event.key === 'ArrowDown' && menuitemIndex > menuitems.length - 1) ? 0 : menuitemIndex;
    menuitems[menuitemIndex].focus();
  }

  _show() {
    if (this._isDisabled()) return;

    this._element.setAttribute('aria-expanded', 'true');
    this._parent.classList.add(OPEN_CLASS);

    setTimeout(() => {
      setFocusToFirstItem(this._dropdown);
    }, 100);    

    if (typeof Popper === 'undefined') {
      throw new TypeError('Dropmenu require Popper (https://popper.js.org)');
    }

    const isPlacementRight = this._parent.classList.contains('-right');
    const isPlacementStatic = this._parent.classList.contains('-static');
    const isPositionFixed = this._parent.classList.contains('-body');

    this._popper = Popper.createPopper(this._element, this._dropdown, {
      placement: isPlacementRight ? 'bottom-end' : 'bottom-start',
      strategy: isPositionFixed ? 'fixed' : 'absolute',
      modifiers: [
        { name: 'preventOverflow', options: { altAxis: true, boundary: 'clippingParents' } },
        { name: 'flip', options: { fallbackPlacements: isPlacementRight ? ['top-end', 'bottom-end'] : ['top-start', 'bottom-start'] } },
        { name: 'offset', options: { offset: [0, 0] } },
        { name: 'applyStyles', enabled: !isPlacementStatic }
      ]
    });

    if (isPlacementRight) this._popper.forceUpdate();

    document.addEventListener("click", this._watchClick_var, true);
  }

  _hide() {
    if (this._isDisabled()) return;

    if (this._isOpen()) {
      this._element.setAttribute('aria-expanded', 'false');
      this._parent.classList.remove(OPEN_CLASS);

      if (this._popper) this._popper.destroy();

      this._element.focus();
    }

    document.removeEventListener("click", this._watchClick_var, true);
  }

  _watchClickOutside(event) {
    if ((event.target != this._element) && (event.target != this._dropdown) && !this._dropdown.contains(event.target)) {
      this._hide();
    }
  }

  toggle(event) {
    if (this._isDisabled()) return;
    if((!(event.key==='Tab' || event.key==='Enter'  || event.key==='Escape' || event.key==='ArrowUp' || event.key==='ArrowDown')) && event.target.type=='text' && this._isOpen() && event.type==='click' ) {
      return;
    }
    if (this._isOpen()) {
      this._hide();
    } else {
      this._show();
    }
  }

  dispose() {
    this._dropdown = null;

    if (this._popper) {
      this._popper.destroy();
      this._popper = null;
    }

    this._element.removeEventListener('keydown', this._menuKeyHandler.bind(this));
    this._dropdown.removeEventListener('keydown', this._menuKeyHandler.bind(this));
    this._selectableOptions.forEach((item)=>{
      item.removeEventListener('click',this._itemClickEvHandler);
    })

    super.dispose();
  }

  static dropdownInterface(element, event) {
    let context = Context.get(element, COMPONENT_KEY);
    if (!context) {
      new Dropdown(element).toggle(event);
    }
  }
}

export default Dropdown

export const dropdownComponent = () => {
  const dropdownComponents = [].slice.call(document.querySelectorAll('.c-dropdown')) || [];

  dropdownComponents.forEach((element) => {
    let targetElement = element.querySelector('[aria-expanded]') || null;
    if(!targetElement) { return;}
    targetElement.addEventListener('click', function(event) {
      Dropdown.dropdownInterface(targetElement, event);
    }, { once: true });
  });

  window.dropdownComponent = dropdownComponent;
};

