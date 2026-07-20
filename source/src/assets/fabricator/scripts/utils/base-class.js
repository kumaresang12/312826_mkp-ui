
import Context from '../utils/context';

class BaseClass {
  constructor(element) {
    element = typeof element === 'string' ? document.querySelector(element) : element;

    if (!element) {
      return;
    }

    this._element = element;

    Context.set(this._element, this.constructor.COMPONENT_KEY, this);
  }

  dispose() {
    Context.remove(this._element, this.constructor.COMPONENT_KEY);
    this._element = null;
  }

  static getContext(element) {
    return Context.get(element, this.COMPONENT_KEY);
  }
}

export default BaseClass