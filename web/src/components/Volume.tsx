import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { usePlayer } from '../store/player';
import { IconButton } from './Controls';
import { Scrubber } from './Scrubber';

export function VolumeControl({ className }: { className?: string }) {
  const volume = usePlayer((state) => state.volume);
  const muted = usePlayer((state) => state.muted);
  const setVolume = usePlayer((state) => state.setVolume);
  const toggleMute = usePlayer((state) => state.toggleMute);
  const Icon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className={className}>
      <div className="flex items-center gap-1">
        <IconButton label={muted ? 'Unmute' : 'Mute'} size="sm" onClick={toggleMute}>
          <Icon size={17} />
        </IconButton>
        <Scrubber value={muted ? 0 : volume * 100} max={100} onChange={(value) => setVolume(value / 100)} className="w-20" label="Volume" />
      </div>
    </div>
  );
}
