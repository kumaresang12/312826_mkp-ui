import { combineReducers } from 'redux';
import commonReducer from './reducers/common.reducer';

export default function createReducer(asyncReducers) {
    return combineReducers({
        commonReducer,
        ...asyncReducers
    });
}
