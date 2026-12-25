import { useEffect } from 'react';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';

const isTyping = (target: EventTarget | null) => {
  const element = target as HTMLElement | null;
  if (!element) return false;
  const tag = element.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element.isContentEditable;
};

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const player = usePlayer.getState();
      const ui = useUI.getState();

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        ui.setPalette(!ui.paletteOpen);
        return;
      }

      if (isTyping(event.target) || ui.paletteOpen) return;

      switch (event.key) {
        case ' ':
          if (player.current) {
            event.preventDefault();
            player.toggle();
          }
          break;
        case 'ArrowRight':
          if (event.shiftKey) player.next();
          else if (player.current) player.seek(player.currentTime + 5);
          break;
        case 'ArrowLeft':
          if (event.shiftKey) player.prev();
          else if (player.current) player.seek(player.currentTime - 5);
          break;
        case 'ArrowUp':
          event.preventDefault();
          player.setVolume(player.volume + 0.05);
          break;
        case 'ArrowDown':
          event.preventDefault();
          player.setVolume(player.volume - 0.05);
          break;
        case 'm':
          player.toggleMute();
          break;
        case 's':
          player.toggleShuffle();
          break;
        case 'r':
          player.cycleRepeat();
          break;
        case 'q':
          ui.setQueueOpen(!ui.queueOpen);
          break;
        case 'f':
          if (player.current) player.setExpanded(!player.expanded);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
