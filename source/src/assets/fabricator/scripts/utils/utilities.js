export const getElementsByClass = elementClass => {
  const elements = document.getElementsByClassName(elementClass);
  return elementsListToArray(elements);
}

export const elementsListToArray = collection => {
  return Array.prototype.slice.call(collection) || [];
}

export const isScrollable = element => {
  return element && element.clientHeight < element.scrollHeight;
}

export const maintainScrollVisibility = (activeElement, scrollParent) => {
  const { offsetHeight, offsetTop } = activeElement;
  const { offsetHeight: parentOffsetHeight, scrollTop } = scrollParent;

  const isAbove = offsetTop < scrollTop;
  const isBelow = (offsetTop + offsetHeight) > (scrollTop + parentOffsetHeight);

  if(isAbove) {
    scrollParent.scrollTo(0, offsetTop);
  } else if(isBelow) {
    scrollParent.scrollTo(0, offsetTop - parentOffsetHeight + offsetHeight);
  }
}

export const filterOptions = (options = [], filter, exclude = []) => {
  return options.filter((option) => {
    const matches = option.toLowerCase().indexOf(filter.toLowerCase()) === 0;
    return matches && exclude.indexOf(option) < 0;
  });
}

export const getIndexByLetter = (options, filter) => {
  const firstMatch = filterOptions(options, filter)[0];
  const allSameLetter = (array) => array.every((letter) => letter === array[0]);

  if (firstMatch) {
    return options.indexOf(firstMatch);
  }

  else if (allSameLetter(filter.split(''))) {
    const matches = filterOptions(options, filter[0]);
    const matchIndex = (filter.length - 1) % matches.length;
    return options.indexOf(matches[matchIndex]);
  }

  else {
    return -1;
  }
}

export const setFocusToFirstItem = (element = document) => {
  let focusableChildren = getFocusableChildren(element);
  let focused = element.querySelector('[autofocus]') || focusableChildren[0];

  if(focused) {
    focused.focus();
  }
}

export const getKeyboardFocusableElements = (element = document) => {
  return [...element.querySelectorAll(
    'a, button, input, textarea, select, details,[tabindex]:not([tabindex="-1"])'
  )]
    .filter(el => !el.hasAttribute('disabled'))
    .filter(el => !el.classList.contains('-disabled'));
}

export const getFocusableChildren = (element = document) => {
  let focusableSelectors = getKeyboardFocusableElements(element);
  return focusableSelectors.filter(child => !!(child.offsetWidth || child.offsetHeight || child.getClientRects().length));
}

export const isElementDisabled = element => {
  if (!element) return true;

  if (element.classList.contains('-disabled')) return true;

  if (typeof element.disabled !== 'undefined') return element.disabled;

  return element.hasAttribute('disabled') && element.getAttribute('disabled') !== 'false';
}

export const generateRandomID = prefix => {
  do {
    prefix += Math.floor(Math.random() * 1000000);
  } while (document.getElementById(prefix));
  return prefix
}