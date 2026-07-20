
const elementMap = new Map();

export default {
    set(element, key, context) {
        if (!elementMap.has(element)) {
            elementMap.set(element, new Map());
        }

        const contextMap = elementMap.get(element);

        if (!contextMap.has(key) && contextMap.size !== 0) {
            return;
        }

        contextMap.set(key, context);
    },

    get(element, key) {
        if (elementMap.has(element)) {
            return elementMap.get(element).get(key) || null;
        }

        return null;
    },

    remove(element, key) {
        if (!elementMap.has(element)) {
            return;
        }

        const contextMap = elementMap.get(element);

        contextMap.delete(key);

        if (contextMap.size === 0) {
            elementMap.delete(element);
        }
    }
}