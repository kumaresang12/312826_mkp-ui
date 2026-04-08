import {applyMiddleware, compose, legacy_createStore as createStore  } from 'redux';
import { thunk } from 'redux-thunk';
import createReducer from './root-reducer';

export default function configureStore() {
    const middleware = [thunk];
    const composeEnhancers =  typeof window === 'object' && window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__
        ? window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__({})
        : compose;

    const enhancer = composeEnhancers(applyMiddleware(...middleware));
    const store = createStore(createReducer(), enhancer);

    store.asyncReducers = {};

    store.injectReducer = (key, asyncReducer) => {
        store.asyncReducers[key] = asyncReducer;
        store.replaceReducer(createReducer(store.asyncReducers));
    };

    return store;
}

export const store = configureStore();