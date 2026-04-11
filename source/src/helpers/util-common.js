/* eslint-disable */
import CryptoJS from 'crypto-js'; 
import { Buffer } from 'buffer';

export const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

const cacheManagerSessionStorage = {
    getItem: (key) => {
        return window.sessionStorage.getItem(key)
    },
    setItem: (key, value) => {
        window.sessionStorage.setItem(key, value);
    },
    removeItem: (key) => {
        window.sessionStorage.removeItem(key)
    },
    clearSession: () => {
        window.sessionStorage.clear()
    }
};

const cacheManagerLocalStorage = {
    getItem: (key) => {
        return window.localStorage.getItem(key);
    },
    setItem: (key, value) => {
        window.localStorage.setItem(key, value);
    },
    removeItem: (key) => {
        window.localStorage.removeItem(key);
    },
    clearLocalStorage: () => {
        window.localStorage.clear();
    }
};



export const Base64EncodeUrl = (str) => {
    return str.replace(/\+/g, '-').replace(/\//g, '_');
}

export const Base64DecodeUrl = (str) => {
    return str.replace(/-/g, '+').replace(/_/g, '/');
}

// Decode Base64
const decodeBase64 = (encodedValue) => {
    try {
        return encodedValue && CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Base64.parse(encodedValue));
    } catch (err) {
        return err;
    };
};

const encryptWithKeyIvAES = (parameter) => {
    const url_iv = Base64DecodeUrl(`${process.env.MYWD_IV}`);
    const iv = new Buffer.from(url_iv, 'base64').toString('ascii');
    const url_key = Base64DecodeUrl(`${process.env.MYWD_KEY}`);
    const aes_key = new Buffer.from(url_key, 'base64').toString('ascii');
    const encrypt = CryptoJS.AES.encrypt(parameter, CryptoJS.enc.Utf8.parse(aes_key), {
        iv: CryptoJS.enc.Utf8.parse(iv),
        mode: CryptoJS.mode.CTR,
        padding: CryptoJS.pad.NoPadding
    });
    return Base64EncodeUrl(encrypt.toString());
};

const decryptWithKeyIvAES = (parameter) => {
    let decrypt = '';
    try{
        const url_iv = Base64DecodeUrl(`${process.env.MYWD_IV}`);
        const iv = new Buffer.from(url_iv, 'base64').toString('ascii');
        const url_key = Base64DecodeUrl(`${process.env.MYWD_KEY}`);
        const aes_key = new Buffer.from(url_key, 'base64').toString('ascii');
        const base64dec = Base64DecodeUrl(parameter);
        decrypt = CryptoJS.AES.decrypt(base64dec, CryptoJS.enc.Utf8.parse(aes_key), {
            iv: CryptoJS.enc.Utf8.parse(iv),
            mode: CryptoJS.mode.CTR,
            padding: CryptoJS.pad.NoPadding
        });
        decrypt = decrypt.toString(CryptoJS.enc.Utf8);
    }
    catch {
        decrypt = undefined;
    }
    return decrypt;
};

const encryptByotCreds = (mywd_iv, mywd_key, plain_text) => {
    let key = Base64DecodeUrl(decodeBase64(mywd_key));
    let iv = Base64DecodeUrl(decodeBase64(mywd_iv));
    const encrypt = CryptoJS.AES.encrypt(plain_text, CryptoJS.enc.Utf8.parse(key), {
        iv: CryptoJS.enc.Utf8.parse(iv),
        mode: CryptoJS.mode.CTR,
        padding: CryptoJS.pad.NoPadding
    });
    return Base64EncodeUrl(encrypt.toString());
};

// Function to get 2-letter initials
const getTwoInitials = (name) => {
  const parts = name.split(/[.\s]/).filter(Boolean); // split by dot or space
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase(); // if single name, take first 2 letters
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(); // first and last letters
}

const allImagesArray = (img) => {
    let images = {};
    img.keys().map((item) => { return images[item.replace('./', '')] = img(item); });
    return images;
};

export const getImage = (imagename) => {
    let src = '', image = '';
    // const logoImages = allImagesArray(require.context('../assets/toolkit/images/logo', false, /\.(png|jpe?g|svg)$/));
    const logoImages = []

    try {
        image = logoImages[imagename];
        if (image !== undefined) {
            src = image;
        } else {
            src = null;
        }
    }
    catch {
        src = null;
    }
    return src;
};

const showInvalidPopup = (message) => {
    let timeLeft = 60;

    const el = document.createElement("div");

    Object.assign(el.style, {
        position: "fixed",
        top: "20px",
        left: "30rem",
        background: "#e53935",
        color: "#fff",
        padding: "12px 16px",
        borderRadius: "6px",
        zIndex: 9999,
        fontSize: "14px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
        minWidth: "220px"
    });

    const updateText = () => {
        el.innerHTML = `
    <div>${message}</div>
    <div style="margin-top:6px;font-size:12px;opacity:0.9;">
        Redirecting in ${timeLeft}s ...
    </div>
`;
    };

    updateText();
    document.body.appendChild(el);

    const interval = setInterval(() => {
        timeLeft -= 1;
        updateText();

        if (timeLeft <= 0) {
            clearInterval(interval);
            el.remove();
        }
    }, 1000);
};


//const showInvalidPopup = (message) => {
//    let timeLeft = 60;
//    let dotCount = 1;

//    const el = document.createElement("div");

//    Object.assign(el.style, {
//        position: "fixed",
//        top: "20px",
//        left: "30rem",
//        background: "#e53935",
//        color: "#fff",
//        padding: "12px 16px",
//        borderRadius: "6px",
//        zIndex: 9999,
//        fontSize: "14px",
//        boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
//        minWidth: "220px"
//    });

//    const updateText = () => {
//        const dots = ".".repeat(dotCount);

//        el.innerHTML = `
//    <div>${message}</div>
//    <div style="margin-top:6px;font-size:12px;opacity:0.9;">
//        Redirecting in ${timeLeft}s ${dots}
//    </div>
//`;
//    };

//    updateText();
//    document.body.appendChild(el);

//    const interval = setInterval(() => {
//        timeLeft -= 1;
//        dotCount = dotCount === 3 ? 1 : dotCount + 1;
//        updateText();

//        if (timeLeft <= 0) {
//            clearInterval(interval);
//            el.remove();
//        }
//    }, 1000);
//};



export {
    encryptByotCreds,
    getTwoInitials,
    cacheManagerSessionStorage,
    cacheManagerLocalStorage,
    encryptWithKeyIvAES,
    decryptWithKeyIvAES,
    allImagesArray,
    showInvalidPopup
};