

const API_URL = import.meta.env.VITE_API_URL;

export async function askQuestion(question) {
  const response = await fetch(`${API_URL}/ask`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${response.status})`);
  }

  return await response.json();
}

export async function uploadPDF(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || `Upload failed (${response.status})`);
  }

  return data;
}

export async function getDocuments() {
  const response = await fetch(`${API_URL}/documents`);

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || `Failed to fetch documents (${response.status})`);
  }

  return data;
}

export async function deleteDocument(paperId) {
  const response = await fetch(`${API_URL}/documents/${paperId}`, {
    method: "DELETE",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || `Delete failed (${response.status})`);
  }

  return data;
}
