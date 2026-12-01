export type User = {
  _id: string;
  name: string;
  email?: string;
};

export type Account = User;

export type Instance = {
  _id: string;
  date: string;
  registeredUserIds: string[];
  attendanceUserIds: string[];
};

export type Event = {
  _id: string;
  name: string;
  details: string;
  instances: Instance[];
  visibility?: "public" | "private";
  creatorId?: string;
  imageUrl?: string;
};

export type PublicEvent = {
  _id: string;
  name: string;
  details: string;
  visibility: "public";
  imageUrl?: string;
  instances: Array<{ _id: string; date: string; registeredCount: number }>;
};

export type Tab = "overview" | "people" | "events";
export type ApiStatus = "checking" | "connected" | "error";
