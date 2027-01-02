import { useState } from 'react';
import type { Habit, Setter } from '../types';
import { Btn, CheckBtn, Sheet } from '../ui';
import { DOW, due, habitTime, today, uid } from '../utils';

const daily = [0, 1, 2, 3, 4, 5, 6];

const plate = '300 g de arroz, 200 g de feijão, 120 g de frango e salada. Pese depois de preparar.';
type Step = Pick<Habit, 'time' | 'name' | 'details' | 'dayTimes'> & { key: string; days?: number[] };
export const plan: Step[] = [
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
    details:
      'Confira a ficha em Treinos. Na sexta, priorize a recuperação se houver fisioterapia. Remaneje a sessão quando necessário.',
    days: [1, 2, 4, 5],
    dayTimes: { 5: '20:30' },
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
  {
    key: 'bed',
    time: '06:32',
    name: 'Arrumar a cama',
    details: 'Abra a janela, arrume a cama e confira as prioridades de hoje.',
  },
  {
    key: 'face',
    time: '06:47',
    name: 'Olhos e mandíbula',
    details:
      'Se houver inchaço, use um pano limpo e fresco por alguns minutos, sem pressionar os olhos. Relaxe a testa e solte a mandíbula.',
  },
  {
    key: 'teeth',
    time: '06:55',
    name: 'Escovar os dentes',
    details:
      'Escova macia e creme dental com flúor. Escove por dois minutos e limpe a língua com delicadeza.',
  },
  {
    key: 'leave',
    time: '07:00',
    name: 'Conferir a mochila',
    days: [1, 2, 3, 4, 5],
    details:
      'Chaves, carteira, celular, garrafa, marmita e itens do treino. Confira o transporte e a primeira tarefa do trabalho.',
  },
  {
    key: 'focus',
    time: '12:15',
    days: [1, 2, 3, 4, 5],
    name: 'Estudo na biblioteca',
    details:
      'Escolha uma matéria. Deixe o celular na mochila, estude por 25 min e tente explicar de memória. Anote uma dúvida para a aula.',
  },
  {
    key: 'english',
    time: '12:50',
    name: 'Inglês e pronúncia',
    details:
      'Ouça um trecho curto, repita em voz alta, grave sua voz e use três palavras novas em frases. Revise amanhã.',
  },
  {
    key: 'water-pm',
    time: '16:00',
    name: 'Conferir a garrafa',
    details:
      'Reponha água e faça uma pausa para se movimentar. Ajuste a hidratação ao calor e ao treino.',
  },
  {
    key: 'recovery',
    time: '18:00',
    days: [3, 5],
    name: 'Fisioterapia',
    details:
      'Siga a sessão orientada. Use o Calendário para registrar a foto e o horário. Esta marcação não substitui esse registro.',
  },
  {
    key: 'walk',
    time: '17:00',
    days: [0, 6],
    name: 'Caminhada leve',
    details:
      'Se liberado e confortável, faça uma caminhada curta. Prefira descanso se houver dor ou inchaço.',
  },
  {
    key: 'weekly',
    time: '10:00',
    days: [0],
    name: 'Revisão semanal',
    details:
      'Troque toalhas e fronha, cuide das unhas, limpe a escova de cabelo e separe roupa limpa. Planeje compras, treinos, contas e três prioridades.',
  },
  {
    key: 'budget',
    time: '19:00',
    dayTimes: { 3: '20:15', 5: '20:15' },
    name: 'Registrar gastos',
    details: 'Anote os gastos em Finanças, confira vencimentos e o saldo da semana.',
  },
  {
    key: 'prepare',
    time: '19:10',
    dayTimes: { 3: '20:25', 5: '20:25' },
    name: 'Organizar o quarto e a mochila',
    details:
      'Guarde chaves e carteira no lugar de sempre. Separe roupa, lanche e material de amanhã. Deixe perecíveis na geladeira.',
  },
  {
    key: 'read',
    time: '22:00',
    name: 'Leitura e reflexão',
    details:
      'Desligue as telas. Leia algumas páginas ou um trecho da Bíblia. Relembre uma atitude positiva e uma conversa em que evitou fofoca.',
  },
  {
    key: 'mind',
    time: '22:25',
    name: 'Meditar e desacelerar',
    details: 'Observe a respiração por alguns minutos, sem prender o ar. Deixe o celular longe da cama.',
  },
  {
    key: 'sleep',
    time: '22:30',
    name: 'Dormir',
    details: 'Deixe o celular de lado. Despertar às 06:30.',
  },
];

type Props = { habits: Habit[]; setHabits: Setter<Habit[]> };
const normalize = (s: string) =>
  s
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
export const findStep = (list: Habit[], step: Step) =>
  list.find((h) => h.routineKey === step.key) ??
  list.find((h) => !h.routineKey && normalize(h.name) === normalize(step.name));
const exists = (list: Habit[], step: Step) => Boolean(findStep(list, step));
plan.sort((a, b) => a.time.localeCompare(b.time));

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
    setHabits((prev) => [
      ...prev,
      ...additions.filter((h) => !exists(prev, { ...h, key: h.routineKey! })),
    ]);
    close();
  }
  return (
    <Sheet title="Minha rotina" onClose={close}>
      <p className="mb-3 text-sm text-mu">
        Escolha o que adicionar aos Hábitos. As porções são exemplos. Ajuste horários, dias e lembretes
        em Hábitos. Os avisos começam desligados.
      </p>
      <button
        className="text-ac text-sm min-h-11"
        onClick={() => setSkip(selected.length ? plan.map((s) => s.key) : [])}
      >
        {selected.length ? 'Desmarcar novos itens' : 'Selecionar novos itens'}
      </button>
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
                  {step.days && step.days.map((d) => DOW[d]).join(', ') + ' · '}
                  {step.dayTimes &&
                    Object.entries(step.dayTimes)
                      .map(([d, t]) => DOW[Number(d)] + ' ' + t)
                      .join(', ') + ' · '}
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
