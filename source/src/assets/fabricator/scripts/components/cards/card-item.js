import {
    addClassToElement,
    addEventListener,
    getQueryHtmlElements,
    removeClassFromElement,
  } from "../../ui-scripts";

    const cardSelect = (className) => {
    const cardCheckboxes = getQueryHtmlElements(
      `.${className} .c-checkbox__input`
    );

      cardCheckboxes.map((checkbox) => {
      addEventListener(checkbox, "click", () => {
        const status = checkbox.checked;
        const parent = checkbox.closest(`.${className}`);
        if (status) {
          addClassToElement(parent, "-active");
        } else {
          removeClassFromElement(parent, "-active");
        }
      });
    });
  };
  export const cardItems = () => {
    cardSelect("c-asset-card");
    cardSelect("c-select-cards");
    cardSelect("c-eco-card");
    cardSelect("c-client-card");
    cardSelect("c-enabler-card");
    cardSelect("c-jour-card");
    cardSelect("c-briefcase-card");
    cardSelect("c-code-card");
  };
