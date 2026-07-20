
import {
    setFocusToFirstItem,
    getFocusableChildren
  } from '../../utils/utilities';
  import Context from '../../utils/context';
  import BaseClass from '../../utils/base-class';

    const COMPONENT_KEY = 'modal';

  let openModalList = [];

    class Modal extends BaseClass {
    constructor(element) {
      super(element);

        this._isShown = false;
      this._id = this._element.id;
      this._previouslyFocused = null;
      this._listeners = {};
      this._closers = [];

        this._init();
    }

    static get COMPONENT_KEY() {
      return COMPONENT_KEY;
    }

    show(event) {
      if (this._isShown) return this;

      this._clearModal(this._element);

        let modalType = this._element.classList.contains('-static') ? 'alertdialog' : 'dialog';
      this._element.removeAttribute('aria-hidden');
      this._element.setAttribute('aria-modal', 'true');
      this._element.setAttribute('role', modalType);

      if (!this._element.querySelector('.c-modal__overlay')) {
        let modalOverlay = document.createElement('div');
        modalOverlay.className = (modalType === 'alertdialog') ? 'c-modal__overlay' : 'c-modal__overlay -dismiss-modal';
        this._element.insertBefore(modalOverlay, this._element.firstChild);
      }

        this._previouslyFocused = document.activeElement;
      this._isShown = true;

      document.getElementsByTagName('body')[0].style.overflow = 'hidden';

        const modalBody = this._element.querySelector('.c-modal__body');
      if (modalBody) modalBody.scrollTop = 0;

        if (!this._closers.length) {
        this._closers = [].slice.call(this._element.querySelectorAll('.-dismiss-modal')) || [];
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

        this._element.setAttribute('aria-hidden', 'true');
      this._element.removeAttribute('aria-modal');
      this._element.removeAttribute('role');

      openModalList.pop();

      document.getElementsByTagName('body')[0].style.overflow = '';

        if (this._previouslyFocused && this._previouslyFocused.focus) {
        this._previouslyFocused.focus();
      }
      this._isShown = false;

      document.body.removeEventListener('focus', this._maintainFocus, true);
      document.removeEventListener('keydown', this._bindKeypress);

      this._fire('hide', event);

        return this;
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

      if (this._isShown && event.key === 'Escape' && this._element.getAttribute('role') !== 'alertdialog') {
        event.preventDefault();
        this.hide(event);
      }

      if (this._isShown && event.key === 'Tab') {
        this._trapTabKey(this._element, event);
      }
    }

      _maintainFocus(event) {
      var dialogTarget = event.target.getAttribute('data-modalid');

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

      _getCurrentModal() {
      if (openModalList && openModalList.length) {
        return openModalList[openModalList.length - 1];
      }
    }

      _closeCurrentModal() {
      const currentModal = this._getCurrentModal();
      if (currentModal) {
        let currentModalContext = Context.get(currentModal, COMPONENT_KEY);
        if (currentModalContext) {
          currentModalContext.hide();
        }
        openModalList.pop();
      }
    }

      _clearModal(modal) {
      if (openModalList.length > 0) {
        this._closeCurrentModal();
      }
      openModalList.push(modal);
    }
  }

    export default Modal

    export const modalComponent = () => {
    const modalComponents = [].slice.call(document.querySelectorAll('[data-modalid]')) || [];

      modalComponents.forEach((element) => {
      element.addEventListener('click', function (event) {
        if (this.tagName === 'A') event.preventDefault();

                let selector = this.getAttribute('data-modalid'),
            target = selector ? document.getElementById(selector) : null,
            context = Context.get(target, COMPONENT_KEY) || new Modal(target);

          context.show(target);
      });
    });

      window.Modal = Modal;
    window.modalComponent = modalComponent;
  };