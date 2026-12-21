import { useEffect, useState } from 'react';
import { Bell, Lock, MapPin, Plus, ShieldCheck } from 'lucide-react';
import { Btn, Card, Sheet, cx } from '../ui';
import {
  capturePhysioLocation, certifyPhysioPhoto, certifiedTime, verifyPhysioPhoto, statusLabels,
  type PhysioRecord, type PhysioRecords, type PhysioStatus,
} from '../physiotherapy';
import LivePhysioCamera from './LivePhysioCamera';

export const statusColors: Record<PhysioStatus, string> = {
  attended: '#22c55e',
  missed: '#ef4444',
  'not-scheduled': '#94a3b8',
};

function Photo({ photo }: { photo: string }) {
  return <img src={photo} alt="Foto do registro de fisioterapia" className="w-full max-h-72 object-contain rounded-xl bg-bg border border-ln" />;
}

function CertifiedPhoto({ record, date }: { record: PhysioRecord; date: string }) {
  const [check, setCheck] = useState<'checking' | 'valid' | 'invalid' | 'offline'>('checking');
  const [retry, setRetry] = useState(0);
  const proof = record.proof;

  useEffect(() => {
    if (!proof || !record.photo) return;
    let active = true;
    setCheck('checking');
    verifyPhysioPhoto(record.photo, date, record.status, proof)
      .then(valid => { if (active) setCheck(valid ? 'valid' : 'invalid'); })
      .catch(() => { if (active) setCheck('offline'); });
    return () => { active = false; };
  }, [proof, record.photo, record.status, date, retry]);

  if (!record.photo) return null;
  const dateValid = proof && Number.isFinite(Date.parse(proof.capturedAt));
  return <div className="space-y-2">
    <Photo photo={record.photo} />
    {proof && dateValid ? <div className="rounded-xl bg-bg border border-ln px-3 py-2">
      <p className="font-semibold tabular-nums">{certifiedTime(proof.capturedAt)}</p>
      <p className="text-xs text-mu">Horário de Brasília · certificado no recebimento da foto</p>
      <div className="mt-1 flex items-center gap-1.5 text-xs">
        {check === 'valid' ? <><ShieldCheck size={15} className="text-green-500" /> Foto e horário verificados</> :
          check === 'checking' ? 'Verificando assinatura…' :
          check === 'invalid' ? <span className="text-danger">Assinatura inválida ou registro alterado</span> : 'Sem conexão para verificar'}
      </div>
      <button type="button" onClick={() => setRetry(n => n + 1)} disabled={check === 'checking'} className="text-xs underline min-h-8 text-mu">Verificar novamente</button>
    </div> : <p className="text-xs text-mu">
      {proof ? 'Assinatura inválida ou registro alterado.' : 'Registro anterior sem certificação de servidor.'}
      {!proof && record.photoTakenAt && Number.isFinite(Date.parse(record.photoTakenAt)) && <> Horário não verificado: {certifiedTime(record.photoTakenAt)} (Brasília).</>}
    </p>}
  </div>;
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
  const isToday = p.date === p.today;
  const certified = !!record?.proof;

  useEffect(() => { setDraft(null); setError(''); }, [p.date]);

  const edit = () => {
    setError('');
    if (!isToday || certified) return;
    setDraft(record ? { ...record, photo: undefined, photoTakenAt: undefined, proof: undefined } : { status: 'attended', note: '', recordedAt: '' });
  };

  const setStatus = (status: PhysioStatus) => {
    setDraft(old => old && old.status !== status ? {
      ...old, status, photo: undefined, photoTakenAt: undefined, proof: undefined, location: undefined,
    } : old);
    setError('');
  };

  const updateReminder = async () => {
    setReminderError('');
    try { await p.onReminderChange(!p.reminderEnabled); }
    catch (e) { setReminderError(e instanceof Error ? e.message : 'Não foi possível sincronizar o lembrete.'); }
  };

  const save = async () => {
    if (!draft || locked || !isToday || certified) return;
    if (!draft.photo || !draft.proof) {
      setError('Tire uma foto com horário certificado para salvar.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (!await verifyPhysioPhoto(draft.photo, p.date, draft.status, draft.proof)) throw new Error('A foto ou o horário não pôde ser verificado. Tire outra foto.');
      await p.onSave(p.date, { ...draft, recordedAt: draft.proof.capturedAt });
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar. Verifique o espaço disponível e tente novamente.');
    } finally { setBusy(false); }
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
            <CertifiedPhoto key={record.proof?.id || p.date} record={record} date={p.date} />
            {record.note && <p className="whitespace-pre-wrap break-words text-sm text-mu">{record.note}</p>}
            {record.location && <p className="text-xs text-mu flex items-center gap-1"><MapPin size={14} /> GPS: {record.location.latitude.toFixed(5)}, {record.location.longitude.toFixed(5)} (±{Math.round(record.location.accuracy)} m)</p>}
          </> : <p className="text-sm text-mu">Sem registro neste dia.</p>}
          {certified ? <p className="text-xs text-mu flex gap-1.5 items-center"><Lock size={14} /> Registro fechado. A foto, o status e o horário não podem ser editados pelo app.</p> :
            isToday ? <Btn onClick={edit} variant={record ? 'ghost' : 'primary'} className="w-full">
              {!record && <Plus size={17} />}{record ? 'Registrar foto certificada' : 'Registrar fisioterapia'}
            </Btn> : <p className="text-xs text-mu">Não é possível registrar uma foto em uma data passada.</p>}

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
        <>
          <LivePhysioCamera key={draft.status} disabled={locked} hasPhoto={!!draft.photo} onCapture={async photo => {
            const original = draft;
            setPhotoBusy(true);
            setError('');
            try {
              const proof = await certifyPhysioPhoto(photo, p.date, original.status);
              setDraft(old => old && old === original ? { ...old, photo, photoTakenAt: proof.capturedAt, proof } : old);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Não foi possível certificar a foto. Confira a conexão.');
            } finally { setPhotoBusy(false); }
          }} />
          {photoBusy && <p role="status" className="text-sm text-mu">Certificando horário no servidor…</p>}
          {draft.photo && <Photo photo={draft.photo} />}
          {draft.proof && <p className="text-sm font-semibold tabular-nums mb-2">{certifiedTime(draft.proof.capturedAt)} · Brasília</p>}
          <p className="text-xs text-mu my-2">Tire a foto ao vivo. O aplicativo não aceita imagens da galeria; a certificação exige conexão com a internet.</p>
          {p.date === p.today && <Btn variant="ghost" className="w-full mb-2" disabled={locked} onClick={async () => {
            setLocationBusy(true); setError('');
            try {
              const location = await capturePhysioLocation();
              setDraft(old => old && { ...old, location });
            } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao obter GPS.'); }
            finally { setLocationBusy(false); }
          }}><MapPin size={17} />{locationBusy ? 'Buscando localização…' : draft.location ? 'Atualizar localização' : 'Registrar localização (opcional)'}</Btn>}
          {draft.location && <div className="flex justify-between gap-2 items-center text-xs text-mu mb-3"><span>GPS: precisão de {Math.round(draft.location.accuracy)} m</span><button type="button" disabled={locked} className="underline" onClick={() => setDraft(old => old && { ...old, location: undefined })}>Remover</button></div>}
        </>
        <label className="block mb-3 text-sm text-mu">Observação (opcional)
          <textarea value={draft.note} disabled={locked} onChange={event => setDraft(old => old && { ...old, note: event.target.value })} placeholder={draft.status === 'missed' ? 'Motivo da falta' : 'Anotações'} rows={2} className="mt-1 bg-bg border border-ln rounded-xl p-3 text-tx w-full" />
        </label>
        {error && <p role="alert" className="text-sm text-red-500 mb-3">{error}</p>}
        <p className="text-xs text-mu mb-3">Foto e GPS ficam no aparelho. O servidor certifica apenas a impressão digital da foto, a data e o status. Após salvar, o registro fica fechado.</p>
        <Btn className="w-full" disabled={locked || !draft.proof} onClick={save}>{busy ? 'Verificando e salvando…' : 'Salvar registro'}</Btn>
      </Sheet>}
    </Card>
  );
}
