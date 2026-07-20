export const htmlCollectionToArray = (collection) => {
  let HtmlArray = [];
  for (let i = 0; i < collection.length; i++) {
    HtmlArray.push(collection[i]);
  }
  return HtmlArray;
};

export const getHtmlElmentsByClass = (elementClass) => {
  const elements = document.getElementsByClassName(elementClass);
  return htmlCollectionToArray(elements);
};

export const getElementById = (id) => {
  return document.getElementById(id);
};

export const getElementsByTagName = (tag) => {
  const elements = document.getElementsByTagName(tag);
  return htmlCollectionToArray(elements);
};

export const addEventListener = (element, eventName, eventHandler) => {
  if (element && element.addEventListener) {
    element.addEventListener(eventName, eventHandler, false);
  } else if (element && element.attachEvent) {
    element.attachEvent("on" + eventName, eventHandler);
  }
};

export const removeClassFromElements = (targetClass, classToRemove) => {
  const elements = getHtmlElmentsByClass(targetClass);
  elements.map((element) => {
    element.classList.remove(classToRemove);
  });
};
export const removeClassFromSeletor = (selector, classToRemove) => {
  const elements = getQueryHtmlElements(selector);
  elements.map((element) => {
    element.classList.remove(classToRemove);
  });
};

export const addClassFromElements = (targetClass, classToRemove) => {
  const elements = getHtmlElmentsByClass(targetClass);
  elements.map((element) => {
    element.classList.add(classToRemove);
  });
};

export const addClassToElement = (element, className) => {
  element.classList.add(className);
};

export const removeClassFromElement = (element, className) => {
  element.classList.remove(className);
};

export const toggleClassElement = (element, className) => {
  element.classList.toggle(className);
};

export const elementHasClass = (element, className) => {
  return element.classList.contains(className);
};

export const getChildElements = (element) => {
  return htmlCollectionToArray(element.children);
};

export const getQueryHtmlElements = (selector) => {
  const collection = document.querySelectorAll(selector);
  return htmlCollectionToArray(collection);
};
