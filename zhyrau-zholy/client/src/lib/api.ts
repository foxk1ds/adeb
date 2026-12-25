// Node-серверге сұраулар. Сервер жауап бермесе — түсінікті қазақша қате.
export type Question = { id: string; question: string; options: string[] };
export type CheckResult = { correct: boolean; correctIndex: number; explanation: string };

const OFFLINE = 'Сервер қолжетімсіз. Сайтты «npm start» арқылы іске қосыңыз.';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  } catch {
    throw new Error(OFFLINE);
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    throw new Error(OFFLINE);
  }
  if (!res.ok) throw new Error(data?.error || OFFLINE);
  return data as T;
}

export const api = {
  questions: () => request<Question[]>('/api/questions'),
  check: (id: string, answer: number) =>
    request<CheckResult>('/api/check', { method: 'POST', body: JSON.stringify({ id, answer }) }),
  wishes: () => request<{ id: string; text: string; createdAt: string }[]>('/api/wishes'),
  addWish: (text: string) =>
    request<{ id: string; text: string; createdAt: string }>('/api/wishes', { method: 'POST', body: JSON.stringify({ text }) }),
};
