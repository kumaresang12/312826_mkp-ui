import Cookies from 'universal-cookie';
import { cookiesSection } from '../dynamicValues.config';

export const cookies = new Cookies();

export const getCookie = (name) => {
    return (
        cookies.get(name)
    );
};

export const setCookie = (name, val) => {
    return (
        cookies.set(name, val, {secure: true, sameSite: true})
    );
}; 

export const clearCookie = (name) => {
    return (
        cookies.remove(name)
    );
}; 

export const deleteCookies =() => {
    const {cookiesAndSessionCommonKey = ""} = cookiesSection || {};
    const allCookies = document.cookie.split(';');
    const matchVal = cookiesAndSessionCommonKey;
    const pattern = `^${matchVal}`;
    const re = new RegExp(pattern, 'i');
    if(allCookies.length > 0){
        for (let i = 0; i < allCookies.length; i+=1){
            if(re.test(allCookies[i])){
                clearCookie(allCookies[i]);
            }
        }
    }
};

export const deleteSessionStorageValue = () =>{
    const {cookiesAndSessionCommonKey = ""} = cookiesSection || {};
    const matchVal = cookiesAndSessionCommonKey;
    const pattern = `^${matchVal}`;
    const re = new RegExp(pattern, 'i');
    if(sessionStorage.length > 0){
        for (let i = 0; i < sessionStorage.length; i+=1) {
            const key = sessionStorage.key(i);
            if(re.test(key)){
                sessionStorage.removeItem(key);
            }
        }
    }
};