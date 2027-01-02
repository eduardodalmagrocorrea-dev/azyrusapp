
import type { Dispatch, SetStateAction } from 'react';

export type Setter<T> = Dispatch<SetStateAction<T>>;

export type Tab =
  | 'home'
  | 'routine'
  | 'habits'
  | 'workouts'
  | 'tasks'
  | 'goals'
  | 'more';

export type MorePage =
  | 'more'
  | 'workouts'
  | 'diet'
  | 'finance'
  | 'history';

export type Habit = {
  id: string;
  name: string;
  category: string;
  days: number[];
  time: string;
  dayTimes?: Partial<Record<number, string>>;
  reminderEnabled?: boolean;
  routineKey?: string;
  details?: string;
  done: string[];
  created: string;
};

export type Task = {
  id: string;
  title: string;
  date: string;
  time: string;
  priority: 0 | 1 | 2;
  category: string;
  done: boolean;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type PhysicalRecord = {
  id: string;
  date: string;
  weight?: number;
  chest?: number;
  waist?: number;
  arm?: number;
  leg?: number;
  bodyFat?: number;
  photo?: string;
  note?: string;
};

export type Goal = {
  id: string;
  title: string;
  desc: string;
  image?: string;
  due: string;
  category: string;
  status: 'ativa' | 'concluída';
  tracked: boolean;
  unit: string;
  start: number;
  current: number;
  target: number;
  pct: number;
  physicalRecords?: PhysicalRecord[];
};

export type ExerciseSet = {
  id: string;
  reps: number;
  weight: number;
};

export type Exercise = {
  photo?: string;
  id: string;
  name: string;
  sets: ExerciseSet[];
  rest: number;
  notes: string;
  pendingWeight?: number;
  pendingReps?: number;
};

export type Workout = {
  id: string;
  name: string;
  date: string;
  day?: number;
  duration: number;
  notes: string;
  exercises: Exercise[];
  completed: boolean;
  completedDates?: string[];
};

export type MealEntry = {
  id: string;
  date: string;
  meal: string;
  food: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type WaterEntry = {
  id: string;
  date: string;
  amount: number;
};

export type FinanceTransaction = {
  id: string;
  date: string;
  type: 'receita' | 'despesa';
  description: string;
  category: string;
  amount: number;
};

export type Settings = {
  name: string;
  theme: 'dark' | 'light';
  onboarded: boolean;
};
