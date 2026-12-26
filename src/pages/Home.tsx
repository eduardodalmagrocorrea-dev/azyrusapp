import { useEffect, useState } from 'react';
import { ChevronDown, SlidersHorizontal, Utensils, ChartNoAxesCombined } from 'lucide-react';
import type { Habit, Setter, Tab, Task, Workout } from '../types';
import { Bar, Btn, CheckBtn, Sheet } from '../ui';
import { DOW, due, habitTime, iso } from '../utils';
import { RoutineSetup, toggleDay } from '../components/Routine';

type Props = {
  name: string;
  habits: Habit[];
  tasks: Task[];
  workouts: Workout[];
  setHabits: Setter<Habit[]>;
  setTasks: Setter<Task[]>;
  go: (tab: Tab, weekday?: number) => void;
  openDiet: () => void;
};

export default function Home({ name, habits, tasks, workouts, setHabits, setTasks, go, openDiet }: Props) {
  const [now, setNow] = useState(() => new Date());
  const [setup, setSetup] = useState(false);
  const [selected, setSelected] = useState('');
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  const key = iso(now);
  const day = now.getDay();
  const clock = now.toTimeString().slice(0, 5);
  const agenda = [
    ...habits
      .filter((h) => due(h, now))
      .map((h) => ({
        id: 'h' + h.id,
        title: h.name,
        time: habitTime(h, day),
        detail: h.details,
        done: h.done.includes(key),
        tab: 'habits' as const,
        toggle: () => toggleDay(setHabits, h.id, key),
      })),
    ...tasks
      .filter((t) => t.date === key)
      .map((t) => ({
        id: 't' + t.id,
        title: t.title,
        time: t.time,
        detail: t.category,
        done: t.done,
        tab: 'tasks' as const,
        toggle: () => setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))),
      })),
  ].sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  type Item = (typeof agenda)[number];
  const pending = agenda.filter((x) => !x.done);
  const done = agenda.filter((x) => x.done);
  const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const current = pending
    .filter((x) => x.time && x.time <= clock && minutes(clock) - minutes(x.time) < 15)
    .at(-1);
  const upcoming = pending.filter((x) => x.time && x.time > clock);
  const focus = current ?? upcoming[0] ?? pending[0];
  const earlier = pending.filter((x) => x !== focus && x.time && x.time < clock);
  const rest = pending.filter((x) => x !== focus && !earlier.includes(x));
  const item = agenda.find((x) => x.id === selected);
  const next = workouts
    .map((w) => {
      const weekday = w.day ?? new Date(w.date + 'T12:00:00').getDay();
      return { weekday, offset: (weekday - day + 7) % 7, name: w.name };
    })
    .filter((w) => Number.isFinite(w.offset))
    .sort((a, b) => a.offset - b.offset)[0];

  function row(x: Item) {
    return (
      <li className="flex items-center gap-2 border-b border-ln last:border-0" key={x.id}>
        <CheckBtn on={x.done} label={x.title} onClick={x.toggle} />
        <button
          className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-14"
          onClick={() => setSelected(x.id)}
        >
          <span className={'row-name ' + (x.done ? 'line-through text-mu' : '')}>{x.title}</span>
          <time className="row-detail">{x.time}</time>
        </button>
      </li>
    );
  }
  function group(label: string, list: Item[]) {
    return (
      list.length > 0 && (
        <details className="border-t border-ln group">
          <summary className="cursor-pointer flex items-center justify-between min-h-12 text-sm text-mu">
            {label} · {list.length}
            <ChevronDown size={16} className="group-open:rotate-180" />
          </summary>
          <ul>{list.map(row)}</ul>
        </details>
      )
    );
  }
  return (
    <div className="dashboard max-w-xl mx-auto">
      <header className="flex items-center justify-between gap-2 mb-5">
        <div className="min-w-0">
          <p className="text-sm text-mu first-letter:uppercase">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="page-title mt-1 break-words">{name.trim() ? 'Olá, ' + name + '.' : 'Seu dia'}</h1>
        </div>
      </header>

      <section className="surface">
        <div className="flex justify-between items-center text-sm mb-2">
          <h2 className="font-semibold">Hoje</h2>
          <span className="text-mu tabular-nums">
            {done.length} de {agenda.length} ·{' '}
            {agenda.length ? Math.round((done.length / agenda.length) * 100) : 0}%
          </span>
        </div>
        <Bar pct={agenda.length ? (done.length / agenda.length) * 100 : 0} />
        {focus ? (
          <div className="mt-5">
            <p className="text-xs font-semibold text-ac tracking-wide uppercase">
              {!focus.time
                ? 'Sem horário'
                : focus === current
                  ? 'Agora'
                  : focus.time < clock
                    ? 'Pendente'
                    : 'A seguir'}{' '}
              {focus.time && ' · ' + focus.time}
            </p>
            <div className="flex items-center gap-3 mt-1">
              <button className="flex-1 min-w-0 min-h-11 text-left" onClick={() => setSelected(focus.id)}>
                <span className="block text-xl font-semibold tracking-tight break-words">{focus.title}</span>
                <span className="mt-1 text-sm text-mu line-clamp-2 break-words">
                  {focus.detail || (focus.tab === 'tasks' ? 'Calendário' : 'Hábitos')}
                </span>
              </button>
              <CheckBtn on={false} label={focus.title} onClick={focus.toggle} />
            </div>
          </div>
        ) : (
          <p className="mt-4">{agenda.length ? 'Tudo em dia!' : 'Seu dia está livre.'}</p>
        )}
        {!habits.some((h) => h.routineKey) && (
          <Btn className="mt-4 w-full" onClick={() => setSetup(true)}>
            Montar minha rotina
          </Btn>
        )}
      </section>
      <section className="mt-4" key={key}>
        {group('Horários anteriores', earlier)}
        {rest.length > 0 && (
          <>
            <h2 className="font-semibold mt-4 mb-1">Restante do dia</h2>
            <ul>{rest.slice(0, 3).map(row)}</ul>
            {group('Ver mais', rest.slice(3))}
          </>
        )}
        {group('Concluídos', done)}
      </section>
      <nav aria-label="Atalhos" className="grid grid-cols-3 mt-5 text-sm">
        <button className="grid justify-items-center gap-1 min-h-14" onClick={openDiet}>
          <Utensils size={19} className="text-ac" />
          Dieta
        </button>
        <button
          className="grid justify-items-center gap-1 min-h-14 border-x border-ln"
          onClick={() => setSetup(true)}
        >
          <SlidersHorizontal size={19} className="text-ac" />
          Rotina
        </button>
        <button className="grid justify-items-center gap-1 min-h-14" onClick={() => go('goals')}>
          <ChartNoAxesCombined size={19} className="text-ac" />
          Evolução
        </button>
      </nav>
      {next && (
        <button
          className="text-sm text-mu w-full min-h-11 break-words"
          onClick={() => go('workouts', next.weekday)}
        >
          {next.offset ? 'Próximo treino · ' + DOW[next.weekday] : 'Treino de hoje'} · {next.name}
        </button>
      )}
      {setup && <RoutineSetup habits={habits} setHabits={setHabits} close={() => setSetup(false)} />}
      {item && (
        <Sheet title={item.time || 'Hoje'} onClose={() => setSelected('')}>
          <p className="font-semibold break-words">{item.title}</p>
          <p className="text-mu mt-2 break-words">{item.detail}</p>
          <Btn
            className="w-full mt-5"
            onClick={() => {
              item.toggle();
              setSelected('');
            }}
          >
            {item.done ? 'Desmarcar' : 'Concluir'}
          </Btn>
          <Btn className="w-full mt-2" variant="ghost" onClick={() => go(item.tab)}>
            {item.tab === 'tasks' ? 'Abrir calendário' : 'Ver hábitos'}
          </Btn>
        </Sheet>
      )}
    </div>
  );
}
