export const SCENES = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
  HOW_TO_PLAY: 'howtoplay',
  SETTINGS: 'settings',
  CATALOG: 'catalog',
};

export class SceneManager {
  constructor() {
    this.current = SCENES.MENU;
    this.previous = SCENES.MENU;
    this.listeners = new Set();
  }

  setScene(nextScene) {
    if (this.current === nextScene) return;
    this.previous = this.current;
    this.current = nextScene;
    for (const listener of this.listeners) {
      listener(this.current, this.previous);
    }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
