let handler = null;

const ToastController = {
  register: (fn) => {
    handler = fn;
  },

  show: (message, options = {}) => {
    handler?.({
      id: Date.now(),
      message,
      duration: options.duration ?? 10000,
      onFinish: options.onFinish
    });
  }
};

export default ToastController;