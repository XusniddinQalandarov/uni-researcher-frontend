// lib/inboxApi.ts
import api from "@/lib/api";

export interface LinkedAccount {
  id: string;
  workspace_id: string;
  platform: "telegram" | "instagram";
  phone_number: string;
  account_name: string | null;
  status: "active" | "expired" | "banned";
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  workspace_id: string;
  linked_account_id: string;
  telegram_chat_id: string;
  student_name: string | null;
  student_username: string | null;
  stage: string;
  is_read: boolean;
  last_message_at: string | null;
  last_message_text: string | null;
}

export interface MessageItem {
  id: string;
  direction: "incoming" | "outgoing";
  text: string;
  telegram_message_id: number | null;
  sent_by: "consultant" | "ai_suggestion" | "auto";
  is_ai_suggestion: boolean;
  created_at: string;
}

export interface StudentProfile {
  gpa: number | null;
  gpa_scale: number | null;
  ielts_score: number | null;
  toefl_score: number | null;
  budget_usd: number | null;
  target_countries: string[];
  interests: string[];
  top_matches: Array<{
    university_name: string;
    program_name: string;
    tier: string;
    score: number;
  }>;
  extracted_at: string | null;
}

export interface ConversationDetail {
  id: string;
  workspace_id: string;
  linked_account_id: string;
  telegram_chat_id: string;
  student_name: string | null;
  student_username: string | null;
  stage: string;
  is_read: boolean;
  last_message_at: string | null;
  messages: MessageItem[];
  student_profile: StudentProfile | null;
}

export interface AiSuggestion {
  id: string;
  conversation_id: string;
  message_id: string;
  suggested_text: string;
  status: "pending" | "approved" | "edited" | "rejected";
  final_text: string | null;
  created_at: string;
}

export async function startLink(workspaceId: string, phoneNumber: string) {
  const res = await api.post(`/workspaces/${workspaceId}/inbox/accounts/start-link`, {
    phone_number: phoneNumber,
  });
  return res.data as { status: "code_sent" };
}

export async function verifyLink(
  workspaceId: string,
  phoneNumber: string,
  code: string,
  password?: string
) {
  const res = await api.post(`/workspaces/${workspaceId}/inbox/accounts/verify-link`, {
    phone_number: phoneNumber,
    code,
    ...(password ? { password } : {}),
  });
  return res.data as LinkedAccount;
}

export async function linkInstagram(workspaceId: string, accessToken: string) {
  const res = await api.post(`/workspaces/${workspaceId}/inbox/accounts/link-instagram`, {
    access_token: accessToken,
  });
  return res.data as LinkedAccount;
}

export async function listAccounts(workspaceId: string) {
  const res = await api.get(`/workspaces/${workspaceId}/inbox/accounts`);
  return res.data as LinkedAccount[];
}

export async function deleteAccount(workspaceId: string, accountId: string) {
  const res = await api.delete(`/workspaces/${workspaceId}/inbox/accounts/${accountId}`);
  return res.data;
}

export async function listConversations(
  workspaceId: string,
  filters?: { stage?: string; is_read?: boolean; account_id?: string }
) {
  const res = await api.get(`/workspaces/${workspaceId}/inbox/conversations`, {
    params: filters,
  });
  return res.data as ConversationSummary[];
}

export async function getConversation(workspaceId: string, convId: string) {
  const res = await api.get(`/workspaces/${workspaceId}/inbox/conversations/${convId}`);
  return res.data as ConversationDetail;
}

export async function updateConversation(
  workspaceId: string,
  convId: string,
  updates: { stage?: string; is_read?: boolean }
) {
  const res = await api.patch(`/workspaces/${workspaceId}/inbox/conversations/${convId}`, updates);
  return res.data;
}

export async function sendMessage(workspaceId: string, convId: string, text: string) {
  const res = await api.post(`/workspaces/${workspaceId}/inbox/conversations/${convId}/send`, { text });
  return res.data as MessageItem;
}

export async function getSuggestion(workspaceId: string, convId: string) {
  const res = await api.get(`/workspaces/${workspaceId}/inbox/conversations/${convId}/suggestion`);
  return res.data as AiSuggestion | null;
}

export async function approveSuggestion(
  workspaceId: string,
  convId: string,
  suggestionId: string,
  finalText?: string
) {
  const res = await api.post(
    `/workspaces/${workspaceId}/inbox/conversations/${convId}/suggestion/approve`,
    { suggestion_id: suggestionId, ...(finalText ? { final_text: finalText } : {}) }
  );
  return res.data as MessageItem;
}

export async function deleteMessage(workspaceId: string, convId: string, messageId: string) {
  const res = await api.delete(
    `/workspaces/${workspaceId}/inbox/conversations/${convId}/messages/${messageId}`
  );
  return res.data;
}

export async function deleteConversation(workspaceId: string, convId: string) {
  const res = await api.delete(`/workspaces/${workspaceId}/inbox/conversations/${convId}`);
  return res.data;
}

export async function sendVoiceMessage(
  workspaceId: string,
  convId: string,
  audioBlob: Blob,
  durationSeconds: number
): Promise<MessageItem> {
  const form = new FormData();
  form.append("audio", audioBlob, "voice.webm");
  form.append("duration", String(durationSeconds));
  const res = await api.post(
    `/workspaces/${workspaceId}/inbox/conversations/${convId}/send-voice`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data as MessageItem;
}
