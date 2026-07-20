import * as type from '../action-types';

// just an example, delete when actual code written
export const setAllAssetsDetails = (allAssetsDetails) => {
  return {
    type: type.ALL_ASSETS_DETAILS,
    allAssetsDetails
  }
};
