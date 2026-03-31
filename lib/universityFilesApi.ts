import api from "@/lib/api";

export interface UniversityDocument {
  id: string;
  university_id: string;
  original_filename: string;
  stored_filename: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
}

export async function listUniversityFiles(
  universityId: string
): Promise<UniversityDocument[]> {
  const res = await api.get(`/universities/${universityId}/files`);
  return res.data as UniversityDocument[];
}

export async function uploadUniversityFile(
  universityId: string,
  file: File
): Promise<UniversityDocument> {
  const form = new FormData();
  form.append("file", file);
  const res = await api.post(`/universities/${universityId}/files`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data as UniversityDocument;
}

export async function deleteUniversityFile(
  universityId: string,
  documentId: string
): Promise<void> {
  await api.delete(`/universities/${universityId}/files/${documentId}`);
}

export async function downloadUniversityFile(
  universityId: string,
  documentId: string,
  filename: string
): Promise<void> {
  const res = await api.get(
    `/universities/${universityId}/files/${documentId}/download`,
    { responseType: "blob" }
  );
  const href = URL.createObjectURL(res.data as Blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}
