import { getCookie } from "./Cookies";
import { cookiesSection } from "../dynamicValues.config";

export const getSignedUrl = (url) => {
    console.log("inside the get url")
    const {cookiesAndSessionCommonKey = ""} = cookiesSection || {};

    const cfKeyPair = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Key-Pair-Id`);
    const cfPolicy = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Policy`);
    const cfSignature = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Signature`);
    console.log(cfKeyPair)
    const signedUrl = `${url}?Key-Pair-Id=${cfKeyPair}&Policy=${cfPolicy}&Signature=${cfSignature}`;
    return (
        signedUrl
    );
};
