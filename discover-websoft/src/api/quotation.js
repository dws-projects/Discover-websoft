import apiClient from "./client";

// Submits a quote request. Works for both guests and logged-in users --
// if the person is logged in, apiClient's interceptor already attaches
// their token, and the backend links the quotation to their account.
export async function submitQuotationRequest(payload) {
  const { data } = await apiClient.post("/quotations", payload);
  return data;
}

export async function downloadUserQuotationPdf(id) {
  const response = await apiClient.get(`/quotations/${id}/user-pdf`, {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `quotation-${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
