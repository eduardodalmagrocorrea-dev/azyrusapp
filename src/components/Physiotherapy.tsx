import { useEffect, useState } from 'react';
import { Bell, Camera, MapPin, Plus } from 'lucide-react';
import { Btn, Card, Sheet, cx } from '../ui';
import {
  capturePhysioLocation, compressPhysioPhoto, statusLabels,
  type PhysioRecord, type PhysioRecords, type PhysioStatus,
} from '../physiotherapy';

export const statusColors: Record<PhysioStatus, string> = {
  attended: '#22c55e',
  missed: '#ef4444',
  'not-scheduled': '#94a3b8',
};

function Photo({ photo }: { photo: string }) {
  return <img src={photo} alt="Foto do registro de fisioterapia" className="w-full max-h-72 object-contain rounded-xl bg-bg border border-ln" />;
}

type Props = {
  date: string;
  dateLabel: string;
  today: string;
  records: PhysioRecords;
  loading: boolean;
  loadError: string;
  reminderEnabled: boolean;
  reminderBusy: boolean;
  onReminderChange: (enabled: boolean) => Promise<void>;
  onSave: (date: string, record: PhysioRecord | null) => Promise<void>;
};

export default function Physiotherapy(p: Props) {
  const record = p.records[p.date];
  const [draft, setDraft] = useState<PhysioRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reminderError, setReminderError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const locked = busy || photoBusy || locationBusy;
  const future = p.date > p.today;

  useEffect(() => { setDraft(null); setError(''); }, [p.date]);

  const edit = () => {
    setError('');
    setDraft(record ? { ...record } : { status: 'attended', note: '', recordedAt: '' });
  };

  const setStatus = (status: PhysioStatus) => {
    setDraft(old => old && old.status !== status ? {
      ...old, status, photo: undefined, photoTakenAt: undefined, location: undefined,
    } : old);
    setError('');
  };

  const updateReminder = async () => {
    setReminderError('');
    try { await p.onReminderChange(!p.reminderEnabled); }
    catch (e) { setReminderError(e instanceof Error ? e.message : 'Não foi possível sincronizar o lembrete.'); }
  };

  const save = async () => {
    if (!draft || locked) return;
    if (draft.status !== 'not-scheduled' && !draft.photo) {
      setError('Tire uma foto para salvar este registro.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await p.onSave(p.date, { ...draft, recordedAt: new Date().toISOString() });
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar. Verifique o espaço disponível e tente novamente.');
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!record || !confirm('Excluir este registro e sua foto?')) return;
    setBusy(true);
    try { await p.onSave(p.date, null); setDraft(null); }
    catch { setError('Não foi possível excluir o registro.'); }
    finally { setBusy(false); }
  };

  return (
    <Card className="mb-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Fisioterapia</h3>
          <p className="text-sm text-mu">{p.dateLabel}</p>
        </div>
        {record && <span className="flex items-center gap-2 text-sm font-medium"><span className="size-2.5 rounded-full" style={{ backgroundColor: statusColors[record.status] }} />{statusLabels[record.status]}</span>}
      </div>
      {p.loading ? <p className="text-sm text-mu">Carregando registros…</p> :
        p.loadError ? <p role="alert" className="text-sm text-red-500">{p.loadError}</p> :
        future ? <p className="text-sm text-mu">A data ainda não chegou.</p> :
        <>
          {record ? <>
            {record.photo && <Photo photo={record.photo} />}
            {record.photoTakenAt && <p className="text-xs text-mu">Foto adicionada em {new Date(record.photoTakenAt).toLocaleString('pt-BR')}</p>}
            {record.note && <p className="whitespace-pre-wrap break-words text-sm text-mu">{record.note}</p>}
            {record.location && <p className="text-xs text-mu flex items-center gap-1"><MapPin size={14} /> GPS: {record.location.latitude.toFixed(5)}, {record.location.longitude.toFixed(5)} (±{Math.round(record.location.accuracy)} m)</p>}
          </> : <p className="text-sm text-mu">Sem registro neste dia.</p>}
          <Btn onClick={edit} variant={record ? 'ghost' : 'primary'} className="w-full">
            {!record && <Plus size={17} />}{record ? 'Editar registro' : 'Registrar fisioterapia'}
          </Btn>
        </>}
      <div className="border-t border-ln pt-3 flex items-center justify-between gap-2">
        <div className="flex gap-2 items-center"><Bell size={17} /><div><p className="text-sm font-medium">Lembrete diário</p><p className="text-xs text-mu">18:30 · horário de Brasília</p></div></div>
        <button type="button" role="switch" aria-checked={p.reminderEnabled} aria-label="Lembrete diário de fisioterapia" disabled={p.reminderBusy} onClick={updateReminder}
          className={cx('shrink-0 rounded-full border border-ln px-3 py-2 text-sm font-medium', p.reminderEnabled ? 'bg-ac text-on' : 'text-mu')}>
          {p.reminderBusy ? '…' : p.reminderEnabled ? 'Ativo' : 'Ativar'}
        </button>
      </div>
      {reminderError && <p role="alert" className="text-sm text-red-500">{reminderError}</p>}
      {draft && <Sheet title="Registrar fisioterapia" onClose={() => { if (!locked) setDraft(null); }}>
        <p className="text-sm text-mu mb-3">{p.dateLabel}</p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {(Object.keys(statusLabels) as PhysioStatus[]).map(status => <button type="button" key={status} disabled={locked} onClick={() => setStatus(status)} aria-pressed={draft.status === status}
            className={cx('rounded-xl border p-3 text-sm font-medium', draft.status === status ? 'border-ac bg-bg' : 'border-ln text-mu')}>
            <span className="flex items-center justify-center gap-1.5"><span className="size-2 rounded-full shrink-0" style={{ backgroundColor: statusColors[status] }} />{statusLabels[status]}</span>
          </button>)}
        </div>
        {draft.status !== 'not-scheduled' && <>
          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-ln rounded-xl mb-3 text-sm font-medium">
            <Camera size={18} />{photoBusy ? 'Processando…' : draft.photo ? 'Trocar foto' : 'Tirar foto'}
            <input className="sr-only" type="file" accept="image/*" capture="environment" disabled={locked} onChange={async event => {
              const file = event.target.files?.[0];
              event.currentTarget.value = '';
              if (!file) return;
              setPhotoBusy(true);
              setError('');
              try {
                const photo = await compressPhysioPhoto(file);
                setDraft(old => old && { ...old, photo, photoTakenAt: new Date().toISOString() });
              } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao processar a foto.'); }
              finally { setPhotoBusy(false); }
            }} />
          </label>
          {draft.photo && <Photo photo={draft.photo} />}
          <p className="text-xs text-mu my-2">Foto obrigatória para registrar presença ou ausência. Evite fotografar outras pessoas; a foto é um registro pessoal, não uma comprovação independente.</p>
          {p.date === p.today && <Btn variant="ghost" className="w-full mb-2" disabled={locked} onClick={async () => {
            setLocationBusy(true); setError('');
            try {
              const location = await capturePhysioLocation();
              setDraft(old => old && { ...old, location });
            } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao obter GPS.'); }
            finally { setLocationBusy(false); }
          }}><MapPin size={17} />{locationBusy ? 'Buscando localização…' : draft.location ? 'Atualizar localização' : 'Registrar localização (opcional)'}</Btn>}
          {draft.location && <div className="flex justify-between gap-2 items-center text-xs text-mu mb-3"><span>GPS: precisão de {Math.round(draft.location.accuracy)} m</span><button type="button" disabled={locked} className="underline" onClick={() => setDraft(old => old && { ...old, location: undefined })}>Remover</button></div>}
        </>}
        <label className="block mb-3 text-sm text-mu">Observação (opcional)
          <textarea value={draft.note} disabled={locked} onChange={event => setDraft(old => old && { ...old, note: event.target.value })} placeholder={draft.status === 'missed' ? 'Motivo da falta' : 'Anotações'} rows={2} className="mt-1 bg-bg border border-ln rounded-xl p-3 text-tx w-full" />
        </label>
        {error && <p role="alert" className="text-sm text-red-500 mb-3">{error}</p>}
        <p className="text-xs text-mu mb-3">Foto e GPS ficam somente neste aparelho. Não são enviados à nuvem.</p>
        <div className="flex gap-2">
          {record && <Btn variant="danger" disabled={locked} onClick={remove}>Excluir</Btn>}
          <Btn className="flex-1" disabled={locked} onClick={save}>{busy ? 'Salvando…' : 'Salvar registro'}</Btn>
        </div>
      </Sheet>}
    </Card>
  );
}
