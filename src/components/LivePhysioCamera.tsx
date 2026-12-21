import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { Btn } from '../ui';
import { takeCameraFrame } from '../physiotherapy';

export default function LivePhysioCamera({ disabled, hasPhoto, onCapture }: {
  disabled: boolean;
  hasPhoto: boolean;
  onCapture: (photo: string) => Promise<void>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const generation = useRef(0);
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  const stop = () => {
    generation.current++;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  };

  useEffect(() => () => { stop(); }, []);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') {
        stop();
        setOpen(false);
        setReady(false);
        setOpening(false);
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, []);

  const close = () => {
    stop(); setOpen(false); setReady(false); setOpening(false);
  };

  const start = async () => {
    if (disabled || opening) return;
    setError('');
    setReady(false);
    setOpen(true);
    setOpening(true);
    const request = ++generation.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('A câmera ao vivo não está disponível neste aparelho.');
      const next = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      if (request !== generation.current) { next.getTracks().forEach(track => track.stop()); return; }
      stream.current = next;
      const player = video.current;
      if (!player) { close(); return; }
      player.srcObject = next;
      await player.play();
      if (request === generation.current) setReady(player.readyState >= 2);
    } catch {
      if (request === generation.current) {
        close();
        setError('Não foi possível abrir a câmera. Verifique a permissão de câmera do AZYRUS.');
      }
    } finally {
      if (request === generation.current) setOpening(false);
    }
  };

  const capture = async () => {
    if (!video.current || !ready || disabled || !stream.current?.getVideoTracks().some(track => track.readyState === 'live')) return;
    try {
      const image = takeCameraFrame(video.current);
      close();
      await onCapture(image);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível tirar a foto.');
    }
  };

  return (
    <div className="space-y-2 mb-3">
      {open ? <>
        <video ref={video} autoPlay muted playsInline onCanPlay={() => setReady(true)}
          className="w-full max-h-64 object-contain rounded-xl bg-black" aria-label="Câmera ao vivo" />
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={close} aria-label="Fechar câmera"><X size={18} /></Btn>
          <Btn className="flex-1" disabled={disabled || opening || !ready} onClick={capture}>
            <Camera size={18} />{opening || !ready ? 'Abrindo câmera…' : 'Capturar foto'}
          </Btn>
        </div>
      </> : <Btn variant={hasPhoto ? 'ghost' : 'primary'} className="w-full" disabled={disabled} onClick={start}>
        <Camera size={18} />{hasPhoto ? 'Tirar outra foto' : 'Abrir câmera'}
      </Btn>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
