export interface Variable {
  id: string;
  name: string; // e.g. "HI"
  options: string[]; // e.g. ["Hello", "Hi", "Greetings"]
  createdAt: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  variables?: Record<string, string>;
  tags?: string[];
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  memberIds: string[];
  createdAt: string;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  content: string;
  recipientIds: string[];
  status: "sent" | "scheduled" | "failed";
  sentAt?: string;
  scheduledAt?: string;
  createdAt: string;
}

export interface Settings {
  displayName: string;
  defaultSignature: boolean;
  scheduledNotifications: boolean;
}
