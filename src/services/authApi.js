import { saveAuth } from "../utils/auth";

const API_BASE_URL = import.meta.env.VITE_API_URL || "";

async function postUserRequest(endpoint, payload) {
  const response = await fetch(`${API_BASE_URL}/api/users/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  return result;
}

export async function registerUser(userDetails) {
  return postUserRequest("register", userDetails);
}

export async function loginUser(credentials) {
  const result = await postUserRequest("login", credentials);

  if (!result?.token || !result?.user) {
    throw new Error("Login response was incomplete");
  }

  saveAuth({ token: result.token, user: result.user });
  return result.user;
}

export async function getInterviewHistory(token) {
  const response = await fetch(`${API_BASE_URL}/api/interviews/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  if (!Array.isArray(result?.interviews)) {
    throw new Error("Interview history response was incomplete");
  }

  return result.interviews;
}

export async function getDepartments() {
  const response = await fetch(`${API_BASE_URL}/api/departments/all`);

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  if (!Array.isArray(result?.departments)) {
    throw new Error("Department response was incomplete");
  }

  return result.departments;
}

export async function updateProfile(token, preferences) {
  const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(preferences),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  if (!result?.user) {
    throw new Error("Profile response was incomplete");
  }

  return result.user;
}

export async function startInterview(token, interviewDetails) {
  const response = await fetch(`${API_BASE_URL}/api/interviews/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(interviewDetails),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || "Could not start the interview");
  }

  if (!result?.interview?._id) {
    throw new Error("Interview response was incomplete");
  }

  return result.interview;
}

export async function getNextInterviewQuestion(token, interviewId) {
  const response = await fetch(`${API_BASE_URL}/api/interviews/${interviewId}/next-question`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || "Could not generate the next question");
  }

  return result;
}

export async function saveInterviewAnswer(token, interviewId, questionId, answer) {
  const response = await fetch(`${API_BASE_URL}/api/interviews/${interviewId}/answer`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ questionId, answer }),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || "Could not save your answer");
  }

  return result;
}

export async function endInterview(token, interviewId) {
  const response = await fetch(`${API_BASE_URL}/api/interviews/${interviewId}/end`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response");
  }

  if (!response.ok) {
    throw new Error(result?.message || "Could not end the interview");
  }

  return result;
}
