import {
    getHtmlElmentsByClass,
    addEventListener,
    elementHasClass,
    addClassToElement,
    removeClassFromElement,
    removeClassFromElements,
  } from "../../ui-scripts";

    const windowScroll = () => {
    const selectCard = document.querySelector(".c-select-card");
    if (selectCard) {
      const preSibling = selectCard.previousElementSibling;

        if (preSibling) {
        const preHeight = preSibling.offsetHeight;
        const preTopOffset = preSibling.offsetTop;

          const selectCardHeight = selectCard.offsetHeight;
        const topOffset = preHeight + preTopOffset;
        const bottomOffset = topOffset + selectCardHeight;

          const windowBottomScroll = window.pageYOffset + window.innerHeight;
        const placeHolder = document.querySelector(".c-select-card__placeholder");

          if (placeHolder) {
          if (bottomOffset > windowBottomScroll) {
            addClassToElement(selectCard, "-fixed");
            placeHolder.style.height = `${selectCardHeight}px`;
          } else {
            removeClassFromElement(selectCard, "-fixed");
            placeHolder.style.height = `0px`;
          }
        }
      }
    }
  };

    export const selectCard = () => {
    windowScroll();
    window.addEventListener("scroll", () => {
      windowScroll();
    });
  };

    window.selectCard = selectCard;

export const select_cloud = () =>{
  let tooltip_close = document.querySelector('.c-select-card__tooltip-close') || null;
  if(tooltip_close) {
      tooltip_close.addEventListener("click", (e) => {
          tooltip_close.closest('.c-select-card__tooltip').classList.add('-hide');
      })
  }
}
