
  import {
    isElementDisabled
  } from '../../utils/utilities';
  import Context from '../../utils/context';
  import BaseClass from '../../utils/base-class';
  import Selectors from '../../utils/selectors';

    const COMPONENT_KEY = 'tabs';
  const OPEN_CLASS = '-show';

    class Tabs extends BaseClass {

    static get COMPONENT_KEY() {
      return COMPONENT_KEY;
    }

    show() {
      if ((this._element.parentNode &&
        this._element.parentNode.nodeType === Node.ELEMENT_NODE &&
        this._element.hasAttribute('aria-controls') &&
        (this._element.getAttribute('aria-selected') === 'true')) ||
        isElementDisabled(this._element)) {
        return;
      }

        const parentElement = this._element.closest('[role="tablist"]');

        if (parentElement) {
        const tabElements = Selectors.children(parentElement, '[role="tab"]');
        const currentIndex = tabElements.indexOf(this._element) || 0;


          tabElements.map((tab, index) => {
          let tabPanelID = tab.hasAttribute('aria-controls') ? tab.getAttribute('aria-controls') : null,
            tabPanel = document.getElementById(tabPanelID);

            tab.setAttribute('aria-selected', 'false');
          tabPanel.classList.remove(OPEN_CLASS);

            if (tabPanel && currentIndex === index) {
            tabPanel.classList.add(OPEN_CLASS);

          }
        });

          this._element.setAttribute('aria-selected', 'true');

          this._element.focus();
      }
    }

    _tabKeyHandler(event) {
      const parentElement = this._element.closest('[role="tablist"]');

        if (parentElement) {
        const isVertical = parentElement.classList.contains('-vertical');
        const tabElements = Selectors.children(parentElement, '[role="tab"]:not(:disabled):not(.-disabled)');

          let currentIndex = tabElements.indexOf(this._element) || 0,
          targetTab = null;

          switch (event.key) {
          case 'End':
            event.preventDefault();
            targetTab = Context.get(tabElements[tabElements.length - 1], COMPONENT_KEY);
            if (targetTab) targetTab.show();
            break;
          case 'Home':
            event.preventDefault();
            targetTab = Context.get(tabElements[0], COMPONENT_KEY);
            if (targetTab) targetTab.show();
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
            event.preventDefault();
            if (
              event.key === 'ArrowLeft' && isVertical ||
              event.key === 'ArrowUp' && !isVertical
            ) break;
            currentIndex = (currentIndex === 0) ? (tabElements.length - 1) : (currentIndex - 1);
            targetTab = Context.get(tabElements[currentIndex], COMPONENT_KEY);
            if (targetTab) targetTab.show();
            break;
          case 'ArrowRight':
          case 'ArrowDown':
            event.preventDefault();
            if (
              event.key === 'ArrowRight' && isVertical ||
              event.key === 'ArrowDown' && !isVertical
            ) break;
            currentIndex = (currentIndex === (tabElements.length - 1)) ? 0 : (currentIndex + 1);
            targetTab = Context.get(tabElements[currentIndex], COMPONENT_KEY);
            if (targetTab) targetTab.show();
            break;
          default:
            break;
        }
      }
    }
  }

    export default Tabs

    export const tabsComponent = () => {
    const tabsComponents = [].slice.call(document.querySelectorAll('[role="tablist"] [role="tab"]')) || [];

      tabsComponents.forEach((element) => {
      element.addEventListener('click', function (event) {
        event.preventDefault();
        let tab = Context.get(this, COMPONENT_KEY) || new Tabs(this);
        tab.show();
      });

        element.addEventListener('keydown', function (event) {
        let tab = Context.get(this, COMPONENT_KEY) || new Tabs(this);
        tab._tabKeyHandler(event);
      });
    });

    window.tabsComponent = tabsComponent;
  };


