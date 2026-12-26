import { useState } from 'react';
import type { Habit, Setter } from '../types';
import { Btn, CheckBtn, Sheet } from '../ui';
import { due, habitTime, today, uid } from '../utils';

const daily = [0, 1, 2, 3, 4, 5, 6];

const plate = '300 g de arroz, 200 g de feijão, 120 g de frango e salada. Pese depois de preparar.';
type Step = Pick<Habit, 'time' | 'name' | 'details' | 'dayTimes'> & { key: string; days?: number[] };
const plan: Step[] = [
  {
    key: 'water',
    time: '06:30',
    name: 'Água ao acordar',
    details: 'Beba água e mantenha a garrafa por perto durante o dia.',
  },
  {
    key: 'posture',
    time: '06:35',
    name: 'Postura cervical',
    details:
      'Olhe à frente e leve a cabeça para trás suavemente, 10 × 5 s. Alinhe as costas na parede 2 × 30 s. Aproxime as escápulas 10 vezes. Pare se doer.',
  },
  { key: 'meal-am', time: '06:40', name: 'Café da manhã', details: '2 pães, 2 ovos e 1 banana.' },
  {
    key: 'skin',
    time: '06:50',
    name: 'Pele e cabelo',
    details:
      'Lavar o rosto, hidratar e aplicar protetor solar. Amassar o cabelo úmido com um pouco de mousse.',
  },
  { key: 'meal-snack', time: '09:30', name: 'Lanche da manhã', details: '1 banana e 30 g de amendoim.' },
  { key: 'meal-lunch', time: '12:00', name: 'Almoço', details: plate },
  {
    key: 'meal-pm',
    time: '15:30',
    name: 'Lanche da tarde',
    details: '1 pão e 2 ovos. Mantenha os ovos refrigerados.',
  },
  {
    key: 'meal-pre',
    time: '18:30',
    name: 'Lanche da noite',
    details: '1 banana, 50 g de aveia e 250 ml de leite. Pré-treino nos dias de academia.',
    dayTimes: { 3: '17:30', 5: '17:30' },
  },
  {
    key: 'gym',
    time: '20:00',
    name: 'Academia',
    details: 'Treino até 21:30. Confira as séries na aba Treinos.',
    days: [1, 2, 4, 5],
  },
  { key: 'meal-dinner', time: '21:45', name: 'Jantar', details: plate },
  {
    key: 'night',
    time: '22:10',
    name: 'Cuidados da noite',
    details: 'Banho, limpeza do rosto, hidratante e higiene bucal.',
  },
  {
    key: 'relax',
    time: '22:20',
    name: 'Relaxamento',
    details: 'Solte os ombros e relaxe a mandíbula por 1 minuto, sem apertar os dentes.',
  },
  { key: 'sleep', time: '22:30', name: 'Dormir', details: 'Deixe o celular de lado. Despertar às 06:30.' },
];

type Props = { habits: Habit[]; setHabits: Setter<Habit[]> };
const normalize = (s: string) =>
  s
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const exists = (list: Habit[], step: Step) =>
  list.some((h) => h.routineKey === step.key || normalize(h.name) === normalize(step.name));

export function RoutineSetup({ habits, setHabits, close }: Props & { close: () => void }) {
  const [skip, setSkip] = useState<string[]>([]);
  const selected = plan.filter((s) => !exists(habits, s) && !skip.includes(s.key));
  function add() {
    const additions = selected.map(({ key, days, ...step }): Habit => ({
      ...step,
      id: uid(),
      routineKey: key,
      days: days ?? daily,
      category: 'Saúde',
      reminderEnabled: false,
      created: today(),
      done: [],
    }));
    setHabits((prev) => [...prev, ...additions.filter((h) => !exists(prev, { ...h, key: h.routineKey! }))]);
    close();
  }
  return (
    <Sheet title="Minha rotina" onClose={close}>
      <p className="mb-3 text-sm text-mu">
        Escolha o que adicionar. Ajuste horários, dias e lembretes em Hábitos. Os avisos começam desligados.
      </p>
      {plan.map((step) => {
        const saved = exists(habits, step);
        return (
          <label key={step.key} className="flex items-start gap-3 border-b border-ln py-3">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-ac"
              disabled={saved}
              checked={saved || !skip.includes(step.key)}
              onChange={() =>
                setSkip((old) =>
                  old.includes(step.key) ? old.filter((k) => k !== step.key) : [...old, step.key],
                )
              }
            />
            <span>
              <span className="text-sm font-semibold">
                {saved ? 'Já cadastrado' : step.time} · {step.name}
              </span>
              {!saved && (
                <span className="block text-sm text-mu">
                  {step.days && 'Seg, ter, qui e sex. '}
                  {step.dayTimes && 'Qua e sex às 17:30. '}
                  {step.details}
                </span>
              )}
            </span>
          </label>
        );
      })}
      <div className="sticky bottom-0 bg-sf py-2">
        <Btn className="w-full" onClick={selected.length ? add : close}>
          {selected.length ? 'Adicionar à rotina (' + selected.length + ')' : 'Fechar'}
        </Btn>
      </div>
    </Sheet>
  );
}

export function toggleDay(setHabits: Setter<Habit[]>, id: string, date: string) {
  setHabits((list) =>
    list.map((h) =>
      h.id !== id
        ? h
        : { ...h, done: h.done.includes(date) ? h.done.filter((d) => d !== date) : [...h.done, date] },
    ),
  );
}

export function MealPlan({ habits, setHabits }: Props) {
  const now = new Date();
  const time = (h: Habit) => habitTime(h, now.getDay());
  const meals = habits
    .filter((h) => h.routineKey?.startsWith('meal-') && due(h, now))
    .sort((a, b) => time(a).localeCompare(time(b)));
  if (!meals.length) return null;
  const date = today();
  return (
    <details className="surface mb-3">
      <summary className="cursor-pointer font-medium">
        Cardápio de hoje · {meals.filter((h) => h.done.includes(date)).length}/{meals.length}
      </summary>
      <p className="my-2 text-sm text-mu">
        Marcar atualiza a rotina. Para somar nutrientes, registre o que comeu no botão +.
      </p>
      {meals.map((h) => (
        <div className="flex gap-2 border-t border-ln py-2" key={h.id}>
          <CheckBtn
            on={h.done.includes(date)}
            label={h.name}
            onClick={() => toggleDay(setHabits, h.id, date)}
          />
          <div>
            <p className="text-sm font-medium">
              {time(h)} · {h.name}
            </p>
            <p className="text-sm text-mu break-words">{h.details}</p>
          </div>
        </div>
      ))}
    </details>
  );
}
