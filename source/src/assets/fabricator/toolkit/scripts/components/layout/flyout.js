
import {
  setFocusToFirstItem,
  getFocusableChildren
} from '../../utils/utilities';
import Context from '../../utils/context';
import BaseClass from '../../utils/base-class';

const COMPONENT_KEY = 'flyout';
const OPEN_CLASS = '-open';

let openFlyoutList = [];

class Flyout extends BaseClass {
  constructor(element) {
    super(element);

    this._isShown = false;
    this._id = this._element.id;
    this._previouslyFocused = null;
    this._listeners = {};
    this._closers = [];
    this._overlay = null;

    this._init();
  }

  static get COMPONENT_KEY() {
    return COMPONENT_KEY;
  }

  show(event) {
    if (this._isShown) return this;

    this._clearFlyout(this._element);

    this._previouslyFocused = document.activeElement;
    this._isShown = true;
    this._element.style.visibility = 'visible';

    this._element.classList.add(OPEN_CLASS);
    this._element.removeAttribute('aria-hidden');
    this._element.setAttribute('aria-modal', 'true');
    this._element.setAttribute('role', 'dialog');

    if (!this._element.classList.contains('-static') && !this._overlay) {
      this._overlay = document.createElement('div');
      this._overlay.className = 'c-flyout__overlay';
      this._element.insertAdjacentElement('afterend', this._overlay);
      this._overlay.addEventListener('click', this._hide.bind(this));
    }

    document.getElementsByTagName('body')[0].style.overflow = 'hidden';

    const flyoutBody = this._element.querySelector('.c-flyout__body');
    if (flyoutBody) flyoutBody.scrollTop = 0;

    if (!this._closers.length) {
      this._closers = [].slice.call(this._element.querySelectorAll('.-dismiss-flyout')) || [];
      this._closers.forEach(closer => {
        closer.addEventListener('click', this._hide.bind(this));
      });
    }

    if(this._element.focus) {
      this._element.focus();
    } else {
      setFocusToFirstItem(this._element);
    }

    document.body.addEventListener('focus', this._maintainFocus, true);
    document.addEventListener('keydown', this._bindKeypress);

    this._fire('show', event);

    return this;
  }

  hide(event) {
    if (!this._isShown) return this;

        this._isShown = false;
    this._element.classList.remove(OPEN_CLASS);

    const complete = () => {    
      this._element.setAttribute('aria-hidden', 'true');
      this._element.removeAttribute('aria-modal');
      this._element.removeAttribute('role');
      this._element.style.visibility = 'hidden';

      if (this._overlay) { 
        this._overlay.removeEventListener('click', this._hide.bind(this));
        this._overlay.remove();
        this._overlay = null;
      }

      openFlyoutList.pop();

      document.getElementsByTagName('body')[0].style.overflow = '';

        if (this._previouslyFocused && this._previouslyFocused.focus) {
        this._previouslyFocused.focus();
        this._previouslyFocused = null;
      }

      document.body.removeEventListener('focus', this._maintainFocus, true);
      document.removeEventListener('keydown', this._bindKeypress);

      this._fire('hide', event);

        return this;
    }

    setTimeout(complete, this._getTransitionDuration(this._element));
  }

  on(type, handler) {
    if (typeof this._listeners[type] === 'undefined') {
      this._listeners[type] = [];
    }

    this._listeners[type].push(handler);

    return this;
  }

  off(type, handler) {
    let index = (this._listeners[type] || []).indexOf(handler)

    if (index > -1) {
      this._listeners[type].splice(index, 1);
    }

    return this;
  }

  dispose() {
    this.hide();

    this._closers.map((closer) => {
      closer.removeEventListener('click', this._hide.bind(this));
    });

    this._isShown = null;
    this._id = null;
    this._previouslyFocused = null;
    this._listeners = null;
    this._closers = null;

    super.dispose();
  }

  _init() {
    this._show = this.show.bind(this);
    this._hide = this.hide.bind(this);
    this._maintainFocus = this._maintainFocus.bind(this);
    this._bindKeypress = this._bindKeypress.bind(this);
  }

  _fire(type, event) {
    let listeners = this._listeners[type] || [];

    listeners.forEach(function (listener) {
      listener(this._element, event)
    }.bind(this));
  }

  _bindKeypress(event) {
    if (!this._element.contains(document.activeElement)) return;

    if (this._isShown && event.key === 'Escape') {
      event.preventDefault();
      this.hide(event);
    }

    if (this._isShown && event.key === 'Tab') {
      this._trapTabKey(this._element, event);
    }
  }

  _maintainFocus(event) {
    var dialogTarget = event.target.getAttribute('data-flyoutid');

    if (this._open && !this._element.contains(event.target) && dialogTarget === this._id) {
      setFocusToFirstItem(this._element);
    }
  }

  _trapTabKey(node, event) {
    let focusableChildren = getFocusableChildren(node);
    let focusedItemIndex = focusableChildren.indexOf(document.activeElement);

    if ((event.key === 'ShiftLeft' || event.key === 'ShiftRight') && focusedItemIndex === 0) {
      focusableChildren[focusableChildren.length - 1].focus();
      event.preventDefault();
    } else if (!(event.key === 'ShiftLeft' || event.key === 'ShiftRight') && focusedItemIndex === focusableChildren.length - 1) {
      focusableChildren[0].focus();
      event.preventDefault();
    }
  }

  _getTransitionDuration() {
    let { transitionDuration, transitionDelay } = window.getComputedStyle(this._element);

    const floatTransitionDuration = Number.parseFloat(transitionDuration);
    const floatTransitionDelay = Number.parseFloat(transitionDelay);

    if (!floatTransitionDuration && !floatTransitionDelay) return 0;

    transitionDuration = transitionDuration.split(',')[0];
    transitionDelay = transitionDelay.split(',')[0];

    return (Number.parseFloat(transitionDuration) + Number.parseFloat(transitionDelay)) * 1000;
  }

  _getCurrentFlyout() {
    if (openFlyoutList && openFlyoutList.length) {
      return openFlyoutList[openFlyoutList.length - 1];
    }
  }

  _closeCurrentFlyout() {
    const currentFlyout = this._getCurrentFlyout();
    if (currentFlyout) {
      let currentFlyoutContext = Context.get(currentFlyout, COMPONENT_KEY);
      if (currentFlyoutContext) {
        currentFlyoutContext.hide();
      }
      openFlyoutList.pop();
    }
  }

  _clearFlyout(flyout) {
    if (openFlyoutList.length > 0) {
      this._closeCurrentFlyout();
    }
    openFlyoutList.push(flyout);
  }
}

export default Flyout

export const flyoutComponent = () => {
  const flyoutComponents = [].slice.call(document.querySelectorAll('[data-flyoutid]')) || [];

  flyoutComponents.forEach((element) => {
    element.addEventListener('click', function (event) {
      if (this.tagName === 'A') event.preventDefault();

      let selector = this.getAttribute('data-flyoutid'),
          target = selector ? document.getElementById(selector) : null,
          context = Context.get(target, COMPONENT_KEY) || new Flyout(target);

      context.show(target);
    });
  });

};

