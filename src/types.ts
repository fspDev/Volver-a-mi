export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  areas_of_work: string[];
  avatar_seed?: string;
  fcm_token?: string;
}

export interface Objective {
  id: string;
  user_id: string;
  title: string;
  date: string;
  is_completed: boolean;
}

export interface DailyMessage {
  id: string;
  author_id: string;
  date: string;
  message_content: string;
}

export type EventTargetType = 'all' | 'group' | 'user';

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  targetType: EventTargetType;
  targetId?: string; // groupId (area_of_work) or userId
  location?: string;
}

export interface GlobalObjective {
  id: string;
  date: string;
  title: string;
  author_id: string;
}
