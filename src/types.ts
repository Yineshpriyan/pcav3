export type AdminType = 'admin' | 'super_admin';
export type IssueStatus = 'Pending' | 'Progress' | 'Done';

export interface User {
  id: string;
  username: string;
  password?: string;
  admin_type: AdminType;
  joined_date: string;
}

export interface Issue {
  id: string;
  issue: string;
  phone: string;
  pcaid: string;
  name: string;
  admin: string; // username or ID reference
  date: string;
  fixed_date: string | null;
  status: IssueStatus;
  note?: string | null;
}

export interface IssueType {
  id: string;
  issue_type: string;
}

export interface AuthSession {
  user: User;
}
