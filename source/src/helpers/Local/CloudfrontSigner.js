import { getCookie } from "./Cookies";
import { cookiesSection } from "../dynamicValues.config";

export const getCdnBaseUrl = () => {
    const cdnUrl = (process.env.CDN_URL || "").trim();
    if (!cdnUrl) return "";
    const withProtocol = /^https?:\/\//i.test(cdnUrl) ? cdnUrl : `https://${cdnUrl}`;
    return withProtocol.replace(/\/+$/, "");
};

export const getSignedUrl = (url) => {
    const {cookiesAndSessionCommonKey = ""} = cookiesSection || {};

    const cfKeyPair = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Key-Pair-Id`);
    const cfPolicy = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Policy`);
    const cfSignature = getCookie(`${cookiesAndSessionCommonKey}CloudFront-Signature`);
    const signedUrl = new URL(url, window.location.origin);
    signedUrl.searchParams.set("Key-Pair-Id", cfKeyPair || "");
    signedUrl.searchParams.set("Policy", cfPolicy || "");
    signedUrl.searchParams.set("Signature", cfSignature || "");
    return signedUrl.toString();
};
