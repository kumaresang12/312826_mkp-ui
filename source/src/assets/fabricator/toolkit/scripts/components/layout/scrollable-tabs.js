HTMLElement.prototype.wrapAll = function (elms) {
  var el = elms.length ? elms[0] : elms;
  var parent = el.parentNode;
  var sibling = el.nextSibling;
  this.appendChild(el);
  while (elms.length) {
    this.appendChild(elms[0]);
  }
  if (sibling) {
    parent.insertBefore(this, sibling);
  } else {
    parent.appendChild(this);
  }
};

class scrollableTabs {
  constructor(htmlNode) {
    this.progenitorNode = htmlNode;
    this.options = {
      scrollSpeedDiv: 2, 
      scrollSpeedStep: 200,
    };
    this.state = {
      containerTranslation: 0,
      wrapperWidth: null,
    };
    this.setup();
    this.bindEvents();
  }

  setup() {
    this.tabsContainer = this.progenitorNode.querySelector(
      ".c-scrollable-tabs__container"
    );
    this.tabsContainer.style.position = "relative";
    this.tabsContWrapper = document.createElement("div");
    this.tabsContWrapper.className = "c-scrollable-tabs__container-wrapper";
    this.tabsContWrapper.wrapAll(this.tabsContainer);
    this.tabs = this.tabsContainer.querySelectorAll(
      ".c-scrollable-tabs__element"
    );
    this.state.wrapperWidth = this.tabsContWrapper.offsetWidth;
    this.insertArrows();
  }

  bindEvents() {
    this.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        this.selectTab(tab);
      });
    });

    this.tabsContainer.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      let wd = ev.wheelDelta;
      this.setContainerTranslation({ wheelDelta: wd });
    });

    this.arrowLeft.addEventListener("click", () => {
      this.setContainerTranslation({
        wheelDelta: this.options.scrollSpeedStep,
      });
    });

    this.arrowRight.addEventListener("click", () => {
      this.setContainerTranslation({
        wheelDelta: -this.options.scrollSpeedStep,
      });
    });


    const wrapperResObs = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        this.init();
        this.setContainerTranslation({ wheelDelta: 0 });
      });
    });
    wrapperResObs.observe(this.tabsContWrapper);
    wrapperResObs.observe(this.tabsContainer);
  }

  init() {
    this.state.wrapperWidth = this.tabsContWrapper.offsetWidth;
    this.manageArrows();
  }

  insertArrows() {
    this.arrowLeft = document.createElement("a");
    this.arrowLeft.setAttribute('href','javascript:;');
    this.arrowLeft.className = "c-scrollable-tabs__arrow";
    this.arrowLeft.classList.add("icon-chevron-left");
    this.arrowLeft.classList.add("-left");

    this.arrowRight = document.createElement("a");
    this.arrowRight.setAttribute('href','javascript:;');
    this.arrowRight.className = "c-scrollable-tabs__arrow";
    this.arrowRight.classList.add("icon-chevron-right");
    this.arrowRight.classList.add("-right");

    this.progenitorNode.prepend(this.arrowLeft);
    this.progenitorNode.append(this.arrowRight);
  }

  manageArrows() {
    const widthDelta =
      this.tabsContWrapper.offsetWidth < this.tabsContainer.offsetWidth;
    this.changeArrowsVisibility({ left: widthDelta, right: widthDelta });
  }

  changeArrowsVisibility({ left, right }) {
    if (
      this.tabsContWrapper.offsetWidth >=
      this.tabsContainer.offsetWidth - 1
    ) {
      left !== undefined && this.arrowLeft.classList.toggle("-hidden", true);
      right !== undefined && this.arrowRight.classList.toggle("-hidden", true);
      return;
    }
    left !== undefined && this.arrowLeft.classList.toggle("-hidden", false);
    right !== undefined && this.arrowRight.classList.toggle("-hidden", false);
    left !== undefined && this.arrowLeft.classList.toggle("-disabled", !left);
    right !== undefined &&
      this.arrowRight.classList.toggle("-disabled", !right);
  }

  selectTab(tab) {

    this.centerToTab(tab);
  }

  centerToTab(tab) {
    const wrapperWidth = this.tabsContWrapper.offsetWidth;
    const tabWidth = tab.offsetWidth;
    const spaceToCenter = Math.ceil((wrapperWidth - tabWidth) / 2);
    const distFromParent = tab.offsetLeft;
    const translation = distFromParent - spaceToCenter;
    this.setContainerTranslation({ value: -translation });
  }

  setContainerTranslation({ wheelDelta, value }) {
    const { containerTranslation, wrapperWidth } = this.state;
    var translationVal =
      value ||
      containerTranslation +
        Math.floor(wheelDelta / this.options.scrollSpeedDiv);
    const widthLeftBound = Math.min(0, translationVal);
    const widthLeftAndRightBound = Math.max(
      wrapperWidth - this.tabsContainer.offsetWidth,
      widthLeftBound
    );
    this.state.containerTranslation = widthLeftAndRightBound;
    this.tabsContainer.style.transform = `translateX(${widthLeftAndRightBound}px)`;

    this.changeArrowsVisibility({
      left: widthLeftAndRightBound < 0,
      right:
        Math.abs(widthLeftAndRightBound) + wrapperWidth <
        this.tabsContainer.offsetWidth,
    });
  }
}

const scrollTabsSlide = () => {
  document.querySelectorAll(".c-scrollable-tabs").forEach((scCont) => {
    new scrollableTabs(scCont);
  });
};

export const scrollTabsInit = () => {
  scrollTabsSlide();
};

