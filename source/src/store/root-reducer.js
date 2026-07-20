import { combineReducers } from 'redux';
import commonReducer from './reducers/common.reducer';
import UserReducer from './reducers/user.reducer';

export default function createReducer(asyncReducers) {
    return combineReducers({
        commonReducer,
        UserReducer,
        ...asyncReducers
    });
}
