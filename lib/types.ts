export type User = {
  _id: string;
  name: string;
};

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
};

export type Tab = "overview" | "people" | "events";
export type ApiStatus = "checking" | "connected" | "error";
