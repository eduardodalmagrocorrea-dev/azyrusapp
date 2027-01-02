import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Dumbbell,
  Eye,
  Leaf,
  Moon,
  Salad,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
} from 'lucide-react';
import { findStep, plan, RoutineSetup, toggleDay } from '../components/Routine';
import { addDays, DOW, due, habitTime, iso } from '../utils';
import type { Habit, Setter } from '../types';
import { Btn, CheckBtn, cx } from '../ui';
import { guides } from './routineGuides';

const icons = [Sparkles, Eye, Salad, Leaf, Dumbbell, Scissors, BookOpen];
const periods = [
  { name: 'Manhã', Icon: Sunrise, start: '', end: '12:00' },
  { name: 'Tarde', Icon: Sun, start: '12:00', end: '18:00' },
  { name: 'Noite', Icon: Moon, start: '18:00', end: '99' },
];
type Props = {
  habits: Habit[];
  setHabits: Setter<Habit[]>;
  navigate: (where: 'habits' | 'workouts' | 'diet' | 'tasks', day?: number) => void;
};

export default function Routines({ habits, setHabits, navigate }: Props) {
  const [now, setNow] = useState(() => new Date());
  const [offset, setOffset] = useState(0);
  const [reading, setReading] = useState(false);
  const [setup, setSetup] = useState(false);
  const [guide, setGuide] = useState(-1);
  const [filter, setFilter] = useState('');
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const date = addDays(now, offset);
  const key = iso(date);
  const day = date.getDay();
  const saved = plan.flatMap((step) => {
    const h = findStep(habits, step);
    return h ? [h] : [];
  });
  const preview = saved.length === 0;
  const items = (
    preview
      ? plan.map((s) => ({
          id: s.key,
          name: s.name,
          time: s.dayTimes?.[day] ?? s.time,
          details: s.details,
          due: !s.days || s.days.includes(day),
          done: false,
          code: s.key,
        }))
      : saved.map((h) => ({
          id: h.id,
          name: h.name,
          time: habitTime(h, day),
          details: h.details,
          due: due(h, date),
          done: h.done.includes(key),
          code: h.routineKey,
        }))
  )
    .filter((x) => x.due)
    .sort((a, b) => (a.time || '98').localeCompare(b.time || '98'));
  const count = items.filter((x) => x.done).length;
  const pct = items.length ? Math.round((count * 100) / items.length) : 0;
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const results = guides
    .map((g, i) => ({ ...g, index: i, Icon: icons[i] }))
    .filter((g) =>
      fold([g.title, g.subtitle, ...g.sections.flat()].join(' ')).includes(fold(filter.trim())),
    );
  if (guide >= 0) results.sort((a, b) => Number(b.index === guide) - Number(a.index === guide));
  function showGuide(i: number) {
    setFilter('');
    setGuide(i);
    setReading(true);
    document.querySelector('main')?.scrollTo(0, 0);
  }
  return (
    <div className="max-w-xl mx-auto pb-6">
      <div className="flex justify-between items-center gap-2 mb-4">
        <h1 className="page-title">Rotinas</h1>
        <button
          className="inline-flex items-center gap-2 text-sm text-ac min-h-11"
          onClick={() => setSetup(true)}
        >
          <SlidersHorizontal size={16} />
          Personalizar
        </button>
      </div>
      <div className="grid grid-cols-2 bg-sf rounded-2xl p-1 mb-5 border border-ln">
        {['Meu dia', 'Guias'].map((label, i) => {
          const Icon = i ? BookOpen : CalendarDays;
          return (
            <button
              key={label}
              aria-pressed={reading === !!i}
              onClick={() => {
                setReading(!!i);
                setGuide(-1);
              }}
              className={cx(
                'min-h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-medium',
                reading === !!i ? 'bg-ac text-on' : 'text-mu',
              )}
            >
              <Icon size={17} />
              {label}
            </button>
          );
        })}
      </div>
      {reading ? (
        <>
          <input
            type="search"
            aria-label="Buscar nos guias"
            className="field mb-4"
            placeholder="Buscar vitamina, pele, treino…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {!results.length && <p className="text-mu">Nenhum guia encontrado. Tente outro termo.</p>}
          {results.map(({ title, subtitle, sections, Icon, index }) => (
            <details open={guide === index} className="surface mb-3 group" key={title}>
              <summary className="flex items-center gap-3 cursor-pointer">
                <span className="rounded-xl bg-ac/10 text-ac size-10 shrink-0 grid place-items-center">
                  <Icon size={20} />
                </span>
                <span className="flex-1 font-semibold">
                  {title}
                  <span className="block font-normal text-sm text-mu">{subtitle}</span>
                </span>
                <ChevronDown size={17} className="text-mu shrink-0 group-open:rotate-180" />
              </summary>
              {sections.map(([heading, ...lines]) => (
                <section key={heading} className="mt-4 border-t border-ln pt-4">
                  <h3 className="font-semibold text-ac text-sm">{heading}</h3>
                  {lines.map((line) => (
                    <p className="text-sm leading-relaxed mt-2" key={line}>
                      {line}
                    </p>
                  ))}
                </section>
              ))}
            </details>
          ))}
          <p className="text-xs leading-relaxed text-mu">
            Para consultar ·{' '}
            {[
              [
                'Pele',
                'https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order',
              ],
              [
                'Alimentação',
                'https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_populacao_brasileira_2ed.pdf',
              ],
              ['Vitaminas', 'https://ods.od.nih.gov/factsheets/list-all/'],
              [
                'Olhos',
                'https://www.mayoclinic.org/diseases-conditions/bags-under-eyes/diagnosis-treatment/drc-20369931',
              ],
              ['Mandíbula', 'https://pubmed.ncbi.nlm.nih.gov/39215439/'],
            ].map(([label, url]) => (
              <a
                key={label}
                className="text-ac mr-3 underline inline-block py-2"
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                {label}
              </a>
            ))}
          </p>
        </>
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 mb-4" aria-label="Próximos sete dias">
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(now, i);
              return (
                <button
                  key={i}
                  onClick={() => setOffset(i)}
                  aria-pressed={i === offset}
                  className={cx(
                    'rounded-2xl py-2 text-xs',
                    i === offset ? 'bg-ac/15 text-ac font-semibold' : 'text-mu',
                  )}
                >
                  {DOW[d.getDay()]}
                  <span className={cx('block text-base font-semibold', i !== offset && 'text-tx')}>
                    {d.getDate()}
                  </span>
                </button>
              );
            })}
          </div>
          <section className="surface flex items-center gap-4">
            <div className="relative size-16 grid place-items-center shrink-0">
              <svg viewBox="0 0 40 40" className="absolute size-full -rotate-90" aria-hidden="true">
                <circle cx="20" cy="20" r="17" fill="none" stroke="var(--ln)" strokeWidth="3" />
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="var(--ac)"
                  strokeWidth="3"
                  pathLength="100"
                  strokeDasharray={pct + ' 100'}
                  strokeLinecap="round"
                />
              </svg>
              <b className="text-sm">{preview || offset ? items.length : pct + '%'}</b>
            </div>
            <div aria-live="polite">
              <h2 className="font-semibold">
                {offset
                  ? date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
                  : preview
                    ? 'Plano de hoje'
                    : count === items.length && count
                      ? 'Dia concluído'
                      : 'Hoje'}
              </h2>
              <p className="text-sm text-mu">
                {preview || offset
                  ? 'Atividades previstas'
                  : count + ' de ' + items.length + ' concluídas'}
              </p>
            </div>
          </section>
          {preview ? (
            <div className="mt-3">
              <Btn className="w-full" onClick={() => setSetup(true)}>
                Escolher atividades
              </Btn>
              <p className="text-xs text-mu mt-2">
                Prévia do plano. Escolha o que incluir em Hábitos para marcar seu progresso.
              </p>
            </div>
          ) : (
            saved.length < plan.length && (
              <button
                className="flex items-center gap-1 text-sm text-ac min-h-11"
                onClick={() => setSetup(true)}
              >
                Ver mais atividades ({plan.length - saved.length}) <ChevronRight size={16} />
              </button>
            )
          )}
          {!items.length && <p className="my-4 text-mu">Sem atividades nesse dia.</p>}
          {periods.map(({ name, start, end, Icon }) => {
            const rows = items.filter((x) => (x.time || '98') >= start && (x.time || '98') < end);
            if (!rows.length) return null;
            return (
              <section key={name} className="mt-5">
                <h2 className="flex items-center gap-2 font-semibold mb-2">
                  <Icon size={18} className="text-ac" />
                  {name}
                  <span className="ml-auto text-mu text-sm font-normal">
                    {!preview && !offset && rows.filter((x) => x.done).length + '/'}
                    {rows.length}
                  </span>
                </h2>
                <div className="surface divide-y divide-ln !py-1">
                  {rows.map((x) => (
                    <div className="flex items-start gap-1 py-1" key={key + x.id}>
                      {!preview && !offset && (
                        <CheckBtn
                          on={x.done}
                          label={x.name}
                          onClick={() => {
                            if (iso(new Date()) === key) toggleDay(setHabits, x.id, key);
                          }}
                        />
                      )}
                      <details className="flex-1 min-w-0 group">
                        <summary className="flex gap-2 cursor-pointer items-center min-h-11 text-sm">
                          <time className="text-mu tabular-nums text-xs">{x.time}</time>
                          <span
                            className={cx(
                              'flex-1 break-words font-medium',
                              x.done && 'line-through text-mu',
                            )}
                          >
                            {x.name}
                          </span>
                          <ChevronDown size={15} className="text-mu group-open:rotate-180" />
                        </summary>
                        <p className="text-sm text-mu pb-3 leading-relaxed break-words">
                          {x.details || 'Edite os detalhes em Hábitos.'}
                        </p>
                        {['face', 'posture', 'relax'].includes(x.code ?? '') && (
                          <button className="text-ac text-sm min-h-11" onClick={() => showGuide(1)}>
                            Guia de olhos e mandíbula
                          </button>
                        )}
                        {['skin', 'night', 'teeth'].includes(x.code ?? '') && (
                          <button className="text-ac text-sm min-h-11" onClick={() => showGuide(0)}>
                            Ver skincare passo a passo
                          </button>
                        )}
                        {x.code === 'gym' && (
                          <button
                            className="text-ac text-sm min-h-11"
                            onClick={() => navigate('workouts', day)}
                          >
                            Ver ficha de treino
                          </button>
                        )}
                        {x.code === 'recovery' && (
                          <button className="text-ac text-sm min-h-11" onClick={() => navigate('tasks')}>
                            Abrir calendário
                          </button>
                        )}
                        {x.code?.startsWith('meal-') && (
                          <button className="text-ac text-sm min-h-11" onClick={() => navigate('diet')}>
                            Abrir dieta
                          </button>
                        )}
                      </details>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
          {!preview && (
            <button className="text-ac text-sm min-h-11 mt-4" onClick={() => navigate('habits')}>
              Editar horários e lembretes em Hábitos
            </button>
          )}
        </>
      )}
      {setup && <RoutineSetup habits={habits} setHabits={setHabits} close={() => setSetup(false)} />}
    </div>
  );
}
