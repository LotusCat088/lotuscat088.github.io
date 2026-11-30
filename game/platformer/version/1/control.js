const Control = {
  keys: new Set(),

  init() {
    addEventListener("keydown", event => {
      this.keys.add(event.code);

      if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
        event.preventDefault();
      }
    });

    addEventListener("keyup", event => {
      this.keys.delete(event.code);
    });
  },

  down(code) {
    return this.keys.has(code);
  }
};

Control.init();
